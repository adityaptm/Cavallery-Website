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

export default function DivisiPointsCard({ isAdmin = false }: { isAdmin?: boolean }) {
  const [rows, setRows] = useState<DivisiPointRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPoints, setEditPoints] = useState(0);
  const [editStars, setEditStars] = useState(0);
  const [editCatatan, setEditCatatan] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPoints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/kas/divisi-points?_t=" + Date.now());
      const json = await res.json();
      if (json.status && Array.isArray(json.data)) {
        setRows(json.data);
      }
    } catch {
      // silent fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPoints();
  }, [loadPoints]);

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
        await loadPoints();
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
    <div
      style={{
        background: "#f7f1e8",
        border: "1px solid rgba(229, 120, 48, 0.35)",
        borderRadius: 16,
        padding: "16px 18px",
        color: "#2a1f16",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: "0.96rem", color: "#9a3412", display: "flex", alignItems: "center", gap: 6 }}>
            <i className="bx bxs-trophy" style={{ color: "#ea580c" }} />
            Peringkat Poin &amp; Bintang Divisi Cavallery
          </div>
          <div style={{ fontSize: "0.74rem", color: "#785a46", marginTop: 2 }}>
            Apresiasi keaktifan &amp; kontribusi 8 divisi pengurus (Poin + Rating Bintang 1–5).
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "20px 0", textAlign: "center", color: "#ea580c", fontSize: "0.85rem" }}>
          <i className="bx bx-loader-alt bx-spin" /> Memuat peringkat divisi...
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 10 }}>
          {rows.map((row, idx) => {
            const isEditing = editingId === row.id;
            const rankColor =
              idx === 0 ? "#d97706" : idx === 1 ? "#64748b" : idx === 2 ? "#b45309" : "#785a46";

            return (
              <div
                key={row.id}
                style={{
                  background: "#ffffff",
                  border: idx === 0 && row.points > 0 ? "1.5px solid #ea580c" : "1px solid rgba(180, 83, 9, 0.2)",
                  borderRadius: 12,
                  padding: "12px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 900,
                          color: "#ffffff",
                          background: rankColor,
                          padding: "2px 7px",
                          borderRadius: 999,
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <span style={{ fontWeight: 800, fontSize: "0.86rem", color: "#1c1917" }}>
                        {row.nama_divisi}
                      </span>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 900,
                      color: "#c2410c",
                      background: "rgba(234, 88, 12, 0.12)",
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
                  <span style={{ fontSize: "0.72rem", color: "#785a46", fontWeight: 700 }}>
                    {Number(row.stars || 0).toFixed(1)} / 5.0
                  </span>
                </div>

                {row.catatan && !isEditing && (
                  <div style={{ fontSize: "0.73rem", color: "#57534e", lineHeight: 1.4 }}>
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
                      marginTop: 4,
                      padding: "4px 10px",
                      borderRadius: 7,
                      border: "1px solid rgba(234, 88, 12, 0.4)",
                      background: "rgba(234, 88, 12, 0.08)",
                      color: "#c2410c",
                      fontSize: "0.72rem",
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
                        style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #d6d3d1", fontSize: "0.78rem" }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={5}
                        step={0.5}
                        value={editStars}
                        onChange={(e) => setEditStars(Number(e.target.value))}
                        placeholder="Bintang (0-5)"
                        style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #d6d3d1", fontSize: "0.78rem" }}
                      />
                    </div>
                    <input
                      type="text"
                      value={editCatatan}
                      onChange={(e) => setEditCatatan(e.target.value)}
                      placeholder="Catatan singkat (opsional)"
                      style={{ padding: "5px 8px", borderRadius: 6, border: "1px solid #d6d3d1", fontSize: "0.78rem" }}
                    />
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSave(row.id)}
                        style={{
                          padding: "5px 10px",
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
                          padding: "5px 10px",
                          borderRadius: 6,
                          border: "1px solid #d6d3d1",
                          background: "#fff",
                          color: "#57534e",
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
