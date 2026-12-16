"use client";

import { useState, useEffect, useCallback } from "react";

interface UserTicket {
  id: number;
  date: string;
  name: string;
  no_anggota: string;
  kategori: string;
  pesan: string;
  status: string;
  feedback?: string | null;
  reviewed_by?: string | null;
  created_at?: string;
}

const KATEGORI_LIST = ["Kritik", "Saran", "Kritik & Saran", "Keluhan", "Lainnya"];

function getTicketStatusStyle(status: string) {
  const s = (status || "Pending").toLowerCase();
  if (s === "selesai" || s === "diterima") {
    return {
      label: status,
      color: "#10b981",
      bg: "rgba(16, 185, 129, 0.14)",
      border: "rgba(16, 185, 129, 0.35)",
      icon: "bx-check-circle",
    };
  }
  if (s === "diproses") {
    return {
      label: "Diproses",
      color: "#3b82f6",
      bg: "rgba(59, 130, 246, 0.14)",
      border: "rgba(59, 130, 246, 0.35)",
      icon: "bx-loader-circle",
    };
  }
  if (s === "ditolak") {
    return {
      label: "Ditolak",
      color: "#ef4444",
      bg: "rgba(239, 68, 68, 0.14)",
      border: "rgba(239, 68, 68, 0.35)",
      icon: "bx-x-circle",
    };
  }
  return {
    label: status || "Pending",
    color: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.14)",
    border: "rgba(245, 158, 11, 0.35)",
    icon: "bx-time-five",
  };
}

export default function KritikSaranPanel({
  sessionUser,
  styles,
}: {
  sessionUser: any;
  styles: Record<string, string>;
}) {
  const [tickets, setTickets] = useState<UserTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [kategori, setKategori] = useState("Kritik & Saran");
  const [pesan, setPesan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const fetchMyTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tickets?mine=1&_t=" + Date.now());
      const json = await res.json();
      if (json.status && Array.isArray(json.data)) {
        setTickets(json.data);
      }
    } catch {
      console.error("Gagal memuat riwayat kritik & saran");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyTickets();
  }, [fetchMyTickets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (pesan.trim().length < 10) {
      setAlert({
        type: "error",
        msg: "Mohon tulis kritik atau saran minimal 10 karakter.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: sessionUser?.nama || "Anggota Cavallery",
          no_anggota: sessionUser?.noAnggota || "-",
          kategori,
          pesan: pesan.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.status) {
        throw new Error(json.message || "Gagal mengirim kritik & saran.");
      }

      setAlert({
        type: "success",
        msg: "Kritik & saran berhasil dikirim ke tim admin Cavallery!",
      });
      setPesan("");
      fetchMyTickets();
    } catch (err: any) {
      setAlert({
        type: "error",
        msg: err?.message || "Terjadi kesalahan koneksi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Form Kirim Kritik & Saran */}
      <div className={`glassCard ${styles.dashCard}`}>
        <div className={styles.header}>
          <div className="badge">
            <i className="bx bx-message-rounded-dots" /> Aspirasi Komunitas
          </div>
          <h1 className={styles.title}>Kritik &amp; Saran</h1>
          <p className={styles.subtitle}>
            Sampaikan masukan, ide, atau keluhan untuk kemajuan Cavallery. Pesan Anda akan masuk langsung ke tiket pengurus dan dapat dipantau status serta tanggapannya di bawah.
          </p>
        </div>

        {alert && (
          <div
            className={`${styles.alertBox} ${
              alert.type === "success" ? styles.alertSuccess : styles.alertError
            }`}
          >
            <i
              className={`bx ${
                alert.type === "success" ? "bx-check-circle" : "bx-error-circle"
              }`}
            />
            <span>{alert.msg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label}>Kategori</label>
              <span className={styles.badgeWajib}>WAJIB</span>
            </div>
            <select
              className={styles.select}
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
            >
              {KATEGORI_LIST.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label}>Pesan Kritik / Saran</label>
              <span className={styles.badgeWajib}>WAJIB</span>
            </div>
            <textarea
              className={styles.input}
              rows={4}
              style={{ minHeight: 110, resize: "vertical", paddingTop: 10 }}
              placeholder="Tuliskan kritik, saran, atau masukan Anda untuk Cavallery..."
              value={pesan}
              onChange={(e) => setPesan(e.target.value)}
              required
            />
          </div>

          <button type="submit" className={styles.submitBtn} disabled={submitting}>
            {submitting ? (
              <>
                <i className="bx bx-loader-alt bx-spin" /> Mengirim...
              </>
            ) : (
              <>
                <i className="bx bx-paper-plane" /> Kirim Kritik &amp; Saran
              </>
            )}
          </button>
        </form>
      </div>

      {/* Riwayat Kritik & Saran + Feedback Admin */}
      <div className={`glassCard ${styles.dashCard}`}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "1.15rem",
              fontWeight: 800,
              color: "var(--primary)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <i className="bx bx-receipt" style={{ color: "var(--gold)" }} />
            Riwayat &amp; Tanggapan Admin
          </h2>
          <button
            type="button"
            onClick={fetchMyTickets}
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              color: "var(--fg)",
              padding: "6px 12px",
              borderRadius: 8,
              fontSize: "0.78rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <i className="bx bx-refresh" /> Refresh
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "28px 0", color: "var(--gold)" }}>
            <i className="bx bx-loader-alt bx-spin" style={{ fontSize: "1.8rem" }} />
            <p style={{ margin: "6px 0 0", fontSize: "0.85rem" }}>Memuat riwayat...</p>
          </div>
        ) : tickets.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "28px 16px",
              borderRadius: 12,
              background: "var(--surface)",
              border: "1px dashed var(--border)",
              color: "var(--fg-muted)",
              fontSize: "0.86rem",
            }}
          >
            Belum ada kritik &amp; saran yang Anda kirimkan.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {tickets.map((t) => {
              const st = getTicketStatusStyle(t.status);
              return (
                <div
                  key={t.id}
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 14,
                    padding: "16px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        background: "rgba(229, 120, 48, 0.14)",
                        color: "var(--gold)",
                        fontWeight: 800,
                        fontSize: "0.75rem",
                      }}
                    >
                      {t.kategori}
                    </span>

                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "4px 12px",
                        borderRadius: 999,
                        background: st.bg,
                        border: `1px solid ${st.border}`,
                        color: st.color,
                        fontSize: "0.78rem",
                        fontWeight: 800,
                      }}
                    >
                      <i className={`bx ${st.icon}`} />
                      {st.label}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.88rem",
                      color: "var(--fg)",
                      lineHeight: 1.55,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {t.pesan}
                  </p>

                  {t.feedback && (
                    <div
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: "rgba(16, 185, 129, 0.08)",
                        border: "1px solid rgba(16, 185, 129, 0.3)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 800,
                          color: "#10b981",
                          marginBottom: 3,
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <i className="bx bx-message-square-detail" /> Feedback Admin
                        {t.reviewed_by ? ` (${t.reviewed_by})` : ""}:
                      </div>
                      <div style={{ fontSize: "0.84rem", color: "var(--fg)", lineHeight: 1.45, whiteSpace: "pre-wrap" }}>
                        {t.feedback}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--fg-muted)",
                      borderTop: "1px solid var(--border)",
                      paddingTop: 8,
                    }}
                  >
                    Dikirim: {t.date || "-"}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
