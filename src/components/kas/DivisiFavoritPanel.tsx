"use client";

import { useState, useEffect, useCallback } from "react";
import { getCurrentJakartaMonthYear } from "@/lib/kasShared";

interface DivisionRow {
  id: number;
  nama: string;
  total_penilai: number;
  rata_nilai: number;
}

interface MyRating {
  id: number;
  divisi_id: number;
  nama_divisi: string;
  tahun: number;
  nilai: number;
  alasan: string;
  updated_at?: string;
}

export default function DivisiFavoritPanel({ isAnggota }: { isAnggota: boolean }) {
  const jakarta = getCurrentJakartaMonthYear();
  const [tahun] = useState(jakarta.tahun);
  const [divisions, setDivisions] = useState<DivisionRow[]>([]);
  const [myRating, setMyRating] = useState<MyRating | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedDivisiId, setSelectedDivisiId] = useState<number>(0);
  const [nilai, setNilai] = useState<number>(0);
  const [alasan, setAlasan] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/kas/penilaian-divisi?tahun=${tahun}&_t=${Date.now()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.status) {
        setDivisions(json.divisions || []);
        if (json.myRating) {
          setMyRating(json.myRating);
          setSelectedDivisiId(Number(json.myRating.divisi_id));
          setNilai(Number(json.myRating.nilai));
          setAlasan(String(json.myRating.alasan || ""));
        } else {
          setMyRating(null);
        }
      }
    } catch {
      setFeedback({ type: "error", msg: "Gagal memuat daftar divisi." });
    } finally {
      setLoading(false);
    }
  }, [tahun]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!selectedDivisiId) {
      setFeedback({ type: "error", msg: "Pilih salah satu divisi terlebih dahulu." });
      return;
    }
    if (nilai < 1 || nilai > 5) {
      setFeedback({ type: "error", msg: "Berikan nilai antara 1 sampai 5 bintang." });
      return;
    }
    if (!alasan.trim()) {
      setFeedback({ type: "error", msg: "Alasan penilaian wajib diisi." });
      return;
    }
    if (alasan.trim().length > 500) {
      setFeedback({ type: "error", msg: "Alasan maksimal 500 karakter." });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/kas/penilaian-divisi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          divisi_id: selectedDivisiId,
          tahun,
          nilai,
          alasan: alasan.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.status) {
        setFeedback({ type: "error", msg: json.message || "Gagal menyimpan penilaian." });
      } else {
        setFeedback({ type: "success", msg: json.message || "Penilaian berhasil disimpan!" });
        await loadData();
      }
    } catch {
      setFeedback({ type: "error", msg: "Terjadi kesalahan koneksi ke server." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <h2
          style={{
            margin: 0,
            fontFamily: "var(--font-cinzel), 'Cinzel', serif",
            fontSize: "1.3rem",
            fontWeight: 800,
            color: "var(--km-text, #2a170b)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <i className="bx bxs-star" style={{ color: "#e9690c" }} />
          Divisi Favorit {tahun}
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: "0.86rem", color: "var(--km-text-muted, #6b5344)" }}>
          Pilih satu divisi favoritmu, beri nilai 1–5 bintang, dan tulis alasanmu. Satu penilaian per member per tahun (kirim ulang akan memperbarui).
        </p>
      </div>

      {feedback && (
        <div
          style={{
            padding: "11px 14px",
            borderRadius: 12,
            fontSize: "0.85rem",
            fontWeight: 600,
            background:
              feedback.type === "success"
                ? "rgba(22, 163, 74, 0.14)"
                : "rgba(220, 38, 38, 0.14)",
            border:
              feedback.type === "success"
                ? "1px solid rgba(22, 163, 74, 0.45)"
                : "1px solid rgba(220, 38, 38, 0.45)",
            color: feedback.type === "success" ? "#15803d" : "#dc2626",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <i className={`bx ${feedback.type === "success" ? "bx-check-circle" : "bx-error-circle"}`} />
          <span>{feedback.msg}</span>
        </div>
      )}

      {loading ? (
        <div style={{ padding: "28px 0", textAlign: "center", color: "var(--km-accent-text, #a84a00)" }}>
          <i className="bx bx-loader-alt bx-spin" style={{ fontSize: "1.6rem" }} />
          <p style={{ margin: "6px 0 0", fontSize: "0.85rem" }}>Memuat data divisi...</p>
        </div>
      ) : (
        <>
          {myRating && (
            <div
              style={{
                padding: "12px 16px",
                borderRadius: 14,
                background: "rgba(22, 163, 74, 0.1)",
                border: "1px solid rgba(22, 163, 74, 0.35)",
                color: "var(--km-text, #2a170b)",
                fontSize: "0.84rem",
              }}
            >
              <strong style={{ color: "#15803d" }}>
                <i className="bx bx-check-circle" /> Penilaian tersimpan ({tahun}):
              </strong>{" "}
              {myRating.nama_divisi} · {myRating.nilai}/5 bintang — &ldquo;{myRating.alasan}&rdquo;
            </div>
          )}

          {!isAnggota ? (
            <div
              style={{
                padding: "18px",
                borderRadius: 14,
                border: "1px dashed var(--km-border-strong)",
                color: "var(--km-text-muted)",
                fontSize: "0.88rem",
                textAlign: "center",
              }}
            >
              Fitur penilaian divisi favorit khusus untuk anggota resmi Cavallery.
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    color: "var(--km-text)",
                    marginBottom: 8,
                  }}
                >
                  Pilih Divisi Favorit <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8 }}>
                  {divisions.map((div) => {
                    const active = selectedDivisiId === div.id;
                    return (
                      <button
                        key={div.id}
                        type="button"
                        onClick={() => setSelectedDivisiId(div.id)}
                        style={{
                          textAlign: "left",
                          padding: "11px 13px",
                          borderRadius: 12,
                          cursor: "pointer",
                          border: active
                            ? "1.5px solid #e9690c"
                            : "1px solid var(--km-border, rgba(168, 74, 0, 0.22))",
                          background: active
                            ? "linear-gradient(135deg, rgba(255, 176, 74, 0.22), rgba(233, 105, 12, 0.14))"
                            : "var(--km-subpanel, rgba(255, 255, 255, 0.6))",
                          color: "var(--km-text)",
                          fontWeight: active ? 800 : 600,
                          fontSize: "0.84rem",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span>{div.nama}</span>
                        {active && <i className="bx bxs-check-circle" style={{ color: "#e9690c", fontSize: "1.1rem" }} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    color: "var(--km-text)",
                    marginBottom: 8,
                  }}
                >
                  Nilai (1–5 Bintang) <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= nilai;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNilai(star)}
                        aria-label={`Nilai ${star} bintang`}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          border: filled ? "1.5px solid #e9690c" : "1px solid var(--km-border)",
                          background: filled
                            ? "linear-gradient(135deg, #ffb04a, #e9690c)"
                            : "var(--km-subpanel)",
                          color: filled ? "#1c1108" : "var(--km-text-muted)",
                          fontSize: "1.3rem",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <i className={`bx ${filled ? "bxs-star" : "bx-star"}`} />
                      </button>
                    );
                  })}
                  {nilai > 0 && (
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--km-accent-text)" }}>
                      {nilai} dari 5
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    color: "var(--km-text)",
                    marginBottom: 6,
                  }}
                >
                  Alasan Penilaian <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <textarea
                  rows={4}
                  maxLength={500}
                  required
                  placeholder="Tulis alasan kenapa divisi ini menjadi favoritmu..."
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 13px",
                    borderRadius: 12,
                    border: "1px solid var(--km-border-strong, rgba(168, 74, 0, 0.35))",
                    background: "var(--km-input-bg, #ffffff)",
                    color: "var(--km-text)",
                    fontSize: "0.88rem",
                    resize: "vertical",
                    boxSizing: "border-box",
                  }}
                />
                <div style={{ textAlign: "right", fontSize: "0.74rem", color: "var(--km-text-muted)", marginTop: 4 }}>
                  {alasan.length}/500 karakter
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                style={{
                  alignSelf: "flex-start",
                  padding: "12px 24px",
                  borderRadius: 12,
                  border: "none",
                  background: "linear-gradient(135deg, #ffb04a, #e9690c)",
                  color: "#1c1108",
                  fontSize: "0.92rem",
                  fontWeight: 800,
                  cursor: saving ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <i className={`bx ${saving ? "bx-loader-alt bx-spin" : "bx-send"}`} />
                {myRating ? "Perbarui Penilaian" : "Kirim Penilaian"}
              </button>
            </form>
          )}

          {/* Ringkasan Rata-Rata Nilai Divisi */}
          {divisions.length > 0 && (
            <div style={{ borderTop: "1px solid var(--km-border)", paddingTop: 14 }}>
              <h3
                style={{
                  margin: "0 0 10px",
                  fontSize: "0.9rem",
                  fontWeight: 800,
                  color: "var(--km-text)",
                }}
              >
                Rekap Penilaian Divisi ({tahun})
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 8 }}>
                {divisions.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid var(--km-border)",
                      background: "var(--km-subpanel)",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      fontSize: "0.8rem",
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "var(--km-text)" }}>{d.nama}</span>
                    <span style={{ color: "var(--km-accent-text)", fontWeight: 800, whiteSpace: "nowrap" }}>
                      ★ {Number(d.rata_nilai || 0).toFixed(1)} ({d.total_penilai})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
