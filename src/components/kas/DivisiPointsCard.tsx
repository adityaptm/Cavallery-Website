"use client";

import { useEffect, useState, useCallback } from "react";

interface DivisiPointRow {
  id: number;
  nama_divisi: string;
  points: number;
  stars: number;
  catatan: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

export default function DivisiPointsCard({
  isAdmin = false,
  refreshKey = 0,
}: {
  isAdmin?: boolean;
  refreshKey?: number;
}) {
  const [rows, setRows] = useState<DivisiPointRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPoints, setEditPoints] = useState(0);
  const [editStars, setEditStars] = useState(0);
  const [editCatatan, setEditCatatan] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPoints = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/kas/divisi-points?_t=" + Date.now(), { cache: "no-store" });
      const json = await res.json();
      if (json.status && Array.isArray(json.data)) {
        setRows(json.data);
      }
    } catch {
      // silent fallback
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPoints(false);
    const interval = setInterval(() => {
      if (editingId === null) {
        loadPoints(true);
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [loadPoints, editingId, refreshKey]);

  const handleSave = async (id: number) => {
    setSaving(true);
    try {
      const res = await fetch("/api/kas/divisi-points", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          points: editPoints,
          stars: editStars,
          catatan: editCatatan,
        }),
      });
      const json = await res.json();
      if (json.status) {
        setEditingId(null);
        await loadPoints(true);
      } else {
        alert(json.message || "Gagal menyimpan nilai divisi.");
      }
    } catch {
      alert("Gagal menghubungi server.");
    } finally {
      setSaving(false);
    }
  };

  const renderStars = (count: number) => {
    const rounded = Math.round(Number(count) || 0);
    return (
      <span style={{ display: "inline-flex", gap: 2, color: "#f59e0b", fontSize: "0.95rem" }}>
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} className={`bx ${i <= rounded ? "bxs-star" : "bx-star"}`} />
        ))}
      </span>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontWeight: 800, fontSize: "1.15rem", color: "var(--gold)", display: "flex", alignItems: "center", gap: 8 }}>
            <i className="bx bxs-trophy" />
            Nilai Keaktifan Divisi Cavallery
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "var(--fg-muted)" }}>
            Peringkat poin &amp; rating bintang (1–5) keaktifan 8 divisi pengurus — diperbarui realtime dari database.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "#10b981",
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981" }} />
            Realtime
          </span>
          <button
            type="button"
            onClick={() => loadPoints(false)}
            style={{
              padding: "5px 11px",
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--bg)",
              color: "var(--fg)",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <i className="bx bx-refresh" /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "28px 0", textAlign: "center", color: "var(--gold)", fontSize: "0.88rem" }}>
          <i className="bx bx-loader-alt bx-spin" style={{ fontSize: "1.4rem" }} />
          <p style={{ margin: "6px 0 0" }}>Memuat peringkat divisi...</p>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
          {rows.map((row, idx) => {
            const isEditing = editingId === row.id;
            const rankColor =
              idx === 0 ? "#d97706" : idx === 1 ? "#64748b" : idx === 2 ? "#b45309" : "var(--fg-muted)";

            return (
              <div
                key={row.id}
                style={{
                  background: "var(--bg)",
                  border: idx === 0 && row.points > 0 ? "1.5px solid var(--gold)" : "1px solid var(--border)",
                  borderRadius: 14,
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 900,
                        color: "#ffffff",
                        background: rankColor,
                        padding: "2px 8px",
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: "0.88rem", color: "var(--fg)" }}>
                      {row.nama_divisi}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 900,
                      color: "var(--gold)",
                      background: "color-mix(in srgb, #ea580c 14%, transparent)",
                      padding: "2px 8px",
                      borderRadius: 8,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.points} pt
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                  {renderStars(row.stars)}
                  <span style={{ fontSize: "0.74rem", color: "var(--fg-muted)", fontWeight: 700 }}>
                    {Number(row.stars || 0).toFixed(1)} / 5.0
                  </span>
                </div>

                {row.catatan && !isEditing && (
                  <div style={{ fontSize: "0.75rem", color: "var(--fg-muted)", lineHeight: 1.4 }}>
                    {row.catatan}
                  </div>
                )}

                {isAdmin && !isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(row.id);
                      setEditPoints(Number(row.points) || 0);
                      setEditStars(Number(row.stars) || 0);
                      setEditCatatan(row.catatan || "");
                    }}
                    style={{
                      alignSelf: "flex-start",
                      marginTop: 2,
                      padding: "5px 12px",
                      borderRadius: 8,
                      border: "1px solid var(--border-gold, rgba(234, 88, 12, 0.45))",
                      background: "color-mix(in srgb, #ea580c 12%, transparent)",
                      color: "var(--gold)",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Edit Nilai
                  </button>
                )}

                {isAdmin && isEditing && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                      <input
                        type="number"
                        min={0}
                        value={editPoints}
                        onChange={(e) => setEditPoints(Number(e.target.value))}
                        placeholder="Poin"
                        style={{
                          padding: "6px 8px",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                          background: "var(--surface)",
                          color: "var(--fg)",
                          fontSize: "0.78rem",
                        }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={5}
                        step={0.5}
                        value={editStars}
                        onChange={(e) => setEditStars(Number(e.target.value))}
                        placeholder="Bintang (0-5)"
                        style={{
                          padding: "6px 8px",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                          background: "var(--surface)",
                          color: "var(--fg)",
                          fontSize: "0.78rem",
                        }}
                      />
                    </div>
                    <input
                      type="text"
                      value={editCatatan}
                      onChange={(e) => setEditCatatan(e.target.value)}
                      placeholder="Catatan singkat (opsional)"
                      style={{
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "1px solid var(--border)",
                        background: "var(--surface)",
                        color: "var(--fg)",
                        fontSize: "0.78rem",
                      }}
                    />
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(row.id)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: 6,
                          border: "none",
                          background: "linear-gradient(135deg, #ea580c, #dc2626)",
                          color: "#fff",
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {saving ? "Menyimpan..." : "Simpan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                          background: "transparent",
                          color: "var(--fg-muted)",
                          fontSize: "0.74rem",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
