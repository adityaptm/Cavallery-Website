"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";

interface HelpdeskTicket {
  id: number;
  date: string;
  name: string;
  no_anggota: string;
  kategori: string;
  pesan: string;
  divisi?: string;
  status: string;
  feedback?: string | null;
  reviewed_by?: string | null;
  image_url?: string | null;
}

const IT_CATEGORIES = [
  "Error Bayar Kas / Upload Bukti",
  "Kendala Login / PIN / Akun Anggota",
  "Kendala KTA Digital / E-Kwitansi",
  "Bug Website / GameRine",
  "Lainnya (Divisi IT)",
];

function getStatusBadge(status: string) {
  const s = (status || "Pending").toLowerCase();
  if (s === "selesai") return { label: "Selesai", color: "#10b981", bg: "rgba(16,185,129,0.14)" };
  if (s === "diproses") return { label: "Diproses", color: "#3b82f6", bg: "rgba(59,130,246,0.14)" };
  if (s === "ditolak") return { label: "Ditolak", color: "#ef4444", bg: "rgba(239,68,68,0.14)" };
  return { label: status || "Pending", color: "#f59e0b", bg: "rgba(245,158,11,0.14)" };
}

export default function HelpdeskPage() {
  const [nama, setNama] = useState("");
  const [noAnggota, setNoAnggota] = useState("");
  const [kategori, setKategori] = useState(IT_CATEGORIES[0]);
  const [pesan, setPesan] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  // Lookup status tiket
  const [lookupQuery, setLookupQuery] = useState("");
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Pre-fill jika user sedang login
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((json) => {
        if (json.status && json.user) {
          if (json.user.nama) setNama(json.user.nama);
          if (json.user.noAnggota) setNoAnggota(json.user.noAnggota);
        }
      })
      .catch(() => {});
  }, []);

  const fetchTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const res = await fetch("/api/tickets?_t=" + Date.now());
      const json = await res.json();
      if (Array.isArray(json)) {
        setTickets(json);
      }
    } catch {}
    setLoadingTickets(false);
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleImageChange = async (file: File | null) => {
    setUploadError(null);
    if (!file) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg", "image/gif"];
    if (!validTypes.includes(file.type)) {
      setUploadError("Format gambar harus JPG, PNG, WebP, atau GIF.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Ukuran gambar maksimal 10 MB.");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);

    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.status || !json.url) {
        throw new Error(json.message || "Gagal mengunggah gambar.");
      }
      setUploadedImageUrl(json.url);
    } catch (err: any) {
      setUploadError(err?.message || "Gagal mengunggah gambar.");
      setUploadedImageUrl(null);
    } finally {
      setUploadingImage(false);
    }
  };

  const clearSelectedImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setUploadedImageUrl(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (!nama.trim()) {
      setAlert({ type: "error", msg: "Nama wajib diisi." });
      return;
    }
    if (pesan.trim().length < 10) {
      setAlert({ type: "error", msg: "Jelaskan kendala minimal 10 karakter." });
      return;
    }
    if (uploadingImage) {
      setAlert({ type: "error", msg: "Tunggu proses unggah gambar selesai terlebih dahulu." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nama.trim(),
          no_anggota: noAnggota.trim() || "-",
          kategori,
          divisi: "IT & Webmaster",
          pesan: pesan.trim(),
          image_url: uploadedImageUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.status) {
        throw new Error(json.message || "Gagal mengirim tiket.");
      }

      setAlert({
        type: "success",
        msg: "Terima kasih! Permintaanmu sudah diterima dan segera diproses oleh Divisi IT. Pantau status & tanggapannya di bagian Cek Status Tiket di bawah.",
      });
      setTimeout(() => {
        setAlert((prev) => (prev?.type === "success" ? null : prev));
      }, 8000);
      setPesan("");
      clearSelectedImage();
      fetchTickets();
    } catch (err: any) {
      setAlert({ type: "error", msg: err?.message || "Terjadi kesalahan koneksi." });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTickets = lookupQuery.trim()
    ? tickets.filter((t) => {
        const q = lookupQuery.trim().toLowerCase();
        return (
          (t.name || "").toLowerCase().includes(q) ||
          (t.no_anggota || "").toLowerCase().includes(q) ||
          String(t.id) === q
        );
      })
    : [];

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "calc(var(--nav-h, 72px) + 28px) 16px 64px",
        background: "radial-gradient(circle at 50% 10%, rgba(255, 107, 26, 0.08) 0%, transparent 60%)",
      }}
    >
      <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", gap: 22 }}>
        {/* Header Card */}
        <div
          style={{
            background: "var(--surface, rgba(24, 20, 18, 0.86))",
            border: "1px solid var(--border, rgba(245, 239, 230, 0.14))",
            borderRadius: 22,
            padding: "28px 22px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
            <span className="badge">
              <i className="bx bx-support" /> Helpdesk Divisi IT Cavallery
            </span>
            <Link
              href="/cavallery-kas"
              style={{
                fontSize: "0.8rem",
                color: "var(--cv-orange, #ff6b1a)",
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <i className="bx bx-wallet" /> Portal Kas
            </Link>
          </div>

          <h1 style={{ margin: "0 0 8px", fontSize: "1.65rem", fontWeight: 900, color: "var(--fg, #f5efe6)" }}>
            Pusat Bantuan &amp; Tiket IT
          </h1>
          <p style={{ margin: "0 0 20px", fontSize: "0.92rem", color: "var(--fg-muted, #cfc6bc)", lineHeight: 1.55 }}>
            Mengalami kendala saat pembayaran kas, error unggah bukti, login akun, atau bug di website? Kirim laporan melalui formulir di bawah agar langsung masuk ke antrean tiket Divisi IT.
          </p>

          {alert && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                marginBottom: 16,
                background: alert.type === "success" ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)",
                border: `1px solid ${alert.type === "success" ? "rgba(16,185,129,0.35)" : "rgba(239,68,68,0.35)"}`,
                color: alert.type === "success" ? "#10b981" : "#ef4444",
                fontSize: "0.88rem",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <i className={`bx ${alert.type === "success" ? "bx-check-circle" : "bx-error-circle"}`} style={{ fontSize: "1.15rem", flexShrink: 0 }} />
                {alert.msg}
              </span>
              <button
                type="button"
                onClick={() => setAlert(null)}
                aria-label="Tutup notifikasi"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "inherit",
                  fontSize: "1.2rem",
                  cursor: "pointer",
                  padding: 0,
                  lineHeight: 1,
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "var(--fg, #f5efe6)", marginBottom: 6 }}>
                  Nama Anggota *
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama panggilan / lengkap"
                  required
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(12, 10, 9, 0.65)",
                    border: "1px solid var(--border, rgba(245,239,230,0.18))",
                    color: "var(--fg, #f5efe6)",
                    fontSize: "0.9rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "var(--fg, #f5efe6)", marginBottom: 6 }}>
                  Nomor Anggota (Opsional)
                </label>
                <input
                  type="text"
                  value={noAnggota}
                  onChange={(e) => setNoAnggota(e.target.value.toUpperCase())}
                  placeholder="Contoh: CAVA-0001"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "rgba(12, 10, 9, 0.65)",
                    border: "1px solid var(--border, rgba(245,239,230,0.18))",
                    color: "var(--fg, #f5efe6)",
                    fontSize: "0.9rem",
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "var(--fg, #f5efe6)", marginBottom: 6 }}>
                Kategori Kendala *
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "rgba(12, 10, 9, 0.85)",
                  border: "1px solid var(--border, rgba(245,239,230,0.18))",
                  color: "var(--fg, #f5efe6)",
                  fontSize: "0.9rem",
                }}
              >
                {IT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "var(--fg, #f5efe6)", marginBottom: 6 }}>
                Detail Kendala / Laporan *
              </label>
              <textarea
                rows={4}
                value={pesan}
                onChange={(e) => setPesan(e.target.value)}
                placeholder="Jelaskan kendala yang Anda alami (misalnya pesan error yang muncul, halaman yang dibuka, perangkat yang digunakan)..."
                required
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "var(--cv-ink-1, rgba(12, 10, 9, 0.65))",
                  border: "1px solid var(--border, rgba(245,239,230,0.18))",
                  color: "var(--fg, #f5efe6)",
                  fontSize: "0.9rem",
                  resize: "vertical",
                }}
              />
            </div>

            <div>
              <label
                htmlFor="helpdesk-image-upload"
                style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, color: "var(--fg, #f5efe6)", marginBottom: 6 }}
              >
                Lampiran Screenshot / Gambar (Opsional)
              </label>
              <input
                ref={fileInputRef}
                id="helpdesk-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handleImageChange(e.target.files?.[0] || null)}
                style={{ display: "none" }}
              />

              {!imagePreview ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    width: "100%",
                    minHeight: 56,
                    padding: "14px 16px",
                    borderRadius: 12,
                    border: "1.5px dashed var(--border-gold, rgba(255, 107, 26, 0.45))",
                    background: "var(--cv-orange-soft, rgba(255, 107, 26, 0.08))",
                    color: "var(--fg, #f5efe6)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    fontSize: "0.88rem",
                    fontWeight: 600,
                  }}
                >
                  <i className="bx bx-image-add" style={{ fontSize: "1.35rem", color: "var(--cv-orange, #ff6b1a)" }} />
                  <span>Pilih gambar atau screenshot kendala (JPG, PNG, WebP · maks 10 MB)</span>
                </button>
              ) : (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: "1px solid var(--border, rgba(245,239,230,0.18))",
                    background: "var(--cv-ink-1, rgba(12, 10, 9, 0.65))",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <img
                    src={imagePreview}
                    alt="Pratinjau lampiran kendala"
                    style={{
                      width: 72,
                      height: 72,
                      objectFit: "cover",
                      borderRadius: 8,
                      border: "1px solid var(--border, rgba(245,239,230,0.16))",
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--fg, #f5efe6)", wordBreak: "break-word" }}>
                      {imageFile?.name || "Gambar terlampir"}
                    </div>
                    <div style={{ fontSize: "0.78rem", marginTop: 4, color: uploadingImage ? "var(--cv-orange, #ff6b1a)" : uploadedImageUrl ? "#10b981" : "#ef4444" }}>
                      {uploadingImage
                        ? "Sedang mengunggah gambar..."
                        : uploadedImageUrl
                          ? "Gambar siap dikirim bersama tiket"
                          : uploadError || "Gagal mengunggah"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelectedImage}
                    style={{
                      minHeight: 44,
                      padding: "8px 12px",
                      borderRadius: 10,
                      border: "1px solid rgba(239, 68, 68, 0.35)",
                      background: "rgba(239, 68, 68, 0.12)",
                      color: "#ef4444",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <i className="bx bx-trash" /> Hapus
                  </button>
                </div>
              )}
              {uploadError && !imagePreview && (
                <div style={{ marginTop: 6, fontSize: "0.8rem", color: "#ef4444", fontWeight: 600 }}>
                  {uploadError}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || uploadingImage}
              style={{
                minHeight: 46,
                padding: "12px 20px",
                borderRadius: 12,
                border: "none",
                background: "linear-gradient(135deg, #ff6b1a, #d9500b)",
                color: "#fff",
                fontWeight: 800,
                fontSize: "0.95rem",
                cursor: submitting || uploadingImage ? "not-allowed" : "pointer",
                opacity: submitting || uploadingImage ? 0.7 : 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <i className={submitting ? "bx bx-loader-alt bx-spin" : "bx bx-send"} />
              {submitting ? "Mengirim Tiket..." : uploadingImage ? "Menunggu Unggah Gambar..." : "Kirim Tiket ke Divisi IT"}
            </button>
          </form>
        </div>

        {/* Cek Status Tiket */}
        <div
          style={{
            background: "var(--surface, rgba(24, 20, 18, 0.86))",
            border: "1px solid var(--border, rgba(245, 239, 230, 0.14))",
            borderRadius: 22,
            padding: "24px 22px",
          }}
        >
          <h2 style={{ margin: "0 0 8px", fontSize: "1.15rem", fontWeight: 800, color: "var(--fg, #f5efe6)" }}>
            Cek Status &amp; Tanggapan Tiket
          </h2>
          <p style={{ margin: "0 0 14px", fontSize: "0.84rem", color: "var(--fg-muted, #a3978c)" }}>
            Masukkan Nama atau Nomor Anggota (contoh: CAVA-0001) untuk memantau status tiket Anda.
          </p>

          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Cari nama atau CAVA-XXXX..."
              style={{
                flex: 1,
                padding: "9px 14px",
                borderRadius: 10,
                background: "rgba(12, 10, 9, 0.65)",
                border: "1px solid var(--border, rgba(245,239,230,0.18))",
                color: "var(--fg, #f5efe6)",
                fontSize: "0.88rem",
              }}
            />
            <button
              type="button"
              onClick={fetchTickets}
              style={{
                padding: "9px 14px",
                borderRadius: 10,
                border: "1px solid var(--border, rgba(245,239,230,0.18))",
                background: "transparent",
                color: "var(--fg, #f5efe6)",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "0.84rem",
              }}
            >
              <i className="bx bx-refresh" />
            </button>
          </div>

          {loadingTickets ? (
            <div style={{ fontSize: "0.85rem", color: "var(--cv-orange, #ff6b1a)" }}>Memuat data tiket...</div>
          ) : !lookupQuery.trim() ? (
            <div style={{ fontSize: "0.84rem", color: "var(--fg-muted, #a3978c)" }}>
              Ketik nama atau nomor anggota pada kolom pencarian di atas.
            </div>
          ) : filteredTickets.length === 0 ? (
            <div style={{ fontSize: "0.84rem", color: "var(--fg-muted, #a3978c)" }}>
              Tidak ada tiket yang cocok dengan "{lookupQuery}".
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filteredTickets.map((t) => {
                const sb = getStatusBadge(t.status);
                return (
                  <div
                    key={t.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "rgba(12, 10, 9, 0.55)",
                      border: "1px solid var(--border, rgba(245,239,230,0.12))",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--cv-orange, #ff6b1a)" }}>
                        #{t.id} · {t.kategori}
                      </span>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 999,
                          background: sb.bg,
                          color: sb.color,
                          fontWeight: 800,
                          fontSize: "0.75rem",
                        }}
                      >
                        {sb.label}
                      </span>
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--fg, #f5efe6)", whiteSpace: "pre-wrap" }} data-i18n-skip="">
                      {t.pesan}
                    </div>
                    {t.image_url && (
                      <div>
                        <a
                          href={t.image_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "6px 10px",
                            borderRadius: 8,
                            background: "var(--cv-orange-soft, rgba(255, 107, 26, 0.1))",
                            border: "1px solid var(--border-gold, rgba(255, 107, 26, 0.35))",
                            color: "var(--cv-orange, #ff6b1a)",
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            textDecoration: "none",
                          }}
                        >
                          <i className="bx bx-image" /> Lihat Lampiran Gambar
                        </a>
                      </div>
                    )}
                    {t.feedback && (
                      <div
                        style={{
                          padding: "8px 10px",
                          borderRadius: 8,
                          background: "rgba(16,185,129,0.08)",
                          border: "1px solid rgba(16,185,129,0.28)",
                          fontSize: "0.82rem",
                          color: "var(--fg, #f5efe6)",
                        }}
                      >
                        <strong style={{ color: "#10b981" }}>Tanggapan Tim IT:</strong> {t.feedback}
                      </div>
                    )}
                    <div style={{ fontSize: "0.72rem", color: "var(--fg-muted, #a3978c)" }}>
                      {t.name} ({t.no_anggota}) • {t.date}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
