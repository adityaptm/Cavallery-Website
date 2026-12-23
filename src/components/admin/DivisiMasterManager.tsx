"use client";

import { useState, useEffect, useCallback } from "react";

interface DivisiItem {
  id: number;
  nama: string;
  total_penilai: number;
  rata_nilai: number;
  total_poin?: number;
}

interface RatingItem {
  id: number;
  member_id: number;
  nama_member: string;
  no_anggota: string;
  nama_divisi: string;
  tahun: number;
  nilai: number;
  alasan: string;
  updated_at: string;
}

export default function DivisiMasterManager() {
  const [items, setItems] = useState<DivisiItem[]>([]);
  const [ratings, setRatings] = useState<RatingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newNama, setNewNama] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editNama, setEditNama] = useState("");
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/divisi?_t=" + Date.now(), { cache: "no-store" });
      const json = await res.json();
      if (json.status) {
        setItems(json.data || []);
        setRatings(json.ratings || []);
      }
    } catch {
      setMsg({ type: "error", text: "Gagal memuat daftar divisi." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (!newNama.trim()) return;
    const res = await fetch("/api/admin/divisi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama: newNama.trim() }),
    });
    const json = await res.json();
    if (json.status) {
      setNewNama("");
      setMsg({ type: "success", text: json.message });
      loadList();
    } else {
      setMsg({ type: "error", text: json.message });
    }
  };

  const handleUpdate = async (id: number) => {
    setMsg(null);
    const res = await fetch("/api/admin/divisi", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, nama: editNama.trim() }),
    });
    const json = await res.json();
    if (json.status) {
      setEditingId(null);
      setMsg({ type: "success", text: json.message });
      loadList();
    } else {
      setMsg({ type: "error", text: json.message });
    }
  };

  const handleDelete = async (id: number, nama: string) => {
    if (!window.confirm(`Hapus divisi "${nama}"? Semua penilaian terkait juga akan terhapus.`)) return;
    setMsg(null);
    const res = await fetch(`/api/admin/divisi?id=${id}`, { method: "DELETE" });
    const json = await res.json();
    if (json.status) {
      setMsg({ type: "success", text: json.message });
      loadList();
    } else {
      setMsg({ type: "error", text: json.message });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ padding: 18, borderRadius: 16, background: "rgba(24,20,18,0.65)", border: "1px solid rgba(255,255,255,0.1)", color: "#f5efe6" }}>
        <h3 style={{ margin: "0 0 6px", fontSize: "1.1rem", fontWeight: 800 }}>
          Master Data Divisi (Penilaian Divisi Favorit)
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "0.8rem", color: "#a3978c" }}>
          Tambah, ubah, atau hapus divisi yang tampil pada menu Divisi Favorit di area member /cavallery-kas.
        </p>

        {msg && (
          <div
            style={{
              marginBottom: 12,
              padding: "8px 12px",
              borderRadius: 8,
              fontSize: "0.82rem",
              background: msg.type === "success" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
              color: msg.type === "success" ? "#34d399" : "#f87171",
            }}
          >
            {msg.text}
          </div>
        )}

        <form onSubmit={handleAdd} style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Nama divisi baru..."
            value={newNama}
            onChange={(e) => setNewNama(e.target.value)}
            style={{
              flex: 1,
              minWidth: 200,
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "#120f0d",
              color: "#fff",
              fontSize: "0.86rem",
            }}
          />
          <button
            type="submit"
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg, #ffb04a, #e9690c)",
              color: "#1c1108",
              fontWeight: 800,
              fontSize: "0.84rem",
              cursor: "pointer",
            }}
          >
            + Tambah Divisi
          </button>
        </form>

        {loading ? (
          <div style={{ padding: 20, textAlign: "center", color: "#ff8f4d" }}>Memuat divisi...</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {items.map((d) => (
              <div
                key={d.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "rgba(0,0,0,0.28)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  flexWrap: "wrap",
                }}
              >
                {editingId === d.id ? (
                  <div style={{ display: "flex", gap: 8, flex: 1, flexWrap: "wrap" }}>
                    <input
                      type="text"
                      value={editNama}
                      onChange={(e) => setEditNama(e.target.value)}
                      style={{
                        flex: 1,
                        minWidth: 160,
                        padding: "6px 10px",
                        borderRadius: 6,
                        border: "1px solid #ff8f4d",
                        background: "#120f0d",
                        color: "#fff",
                        fontSize: "0.84rem",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdate(d.id)}
                      style={{ padding: "6px 12px", borderRadius: 6, border: "none", background: "#10b981", color: "#fff", fontWeight: 700, fontSize: "0.78rem", cursor: "pointer" }}
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      style={{ padding: "6px 12px", borderRadius: 6, border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "#ccc", fontSize: "0.78rem", cursor: "pointer" }}
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{d.nama}</div>
                      <div style={{ fontSize: "0.74rem", color: "#a3978c" }}>
                        Total {Number(d.total_poin || 0)} pt · {d.total_penilai} penilaian · rata-rata ★ {Number(d.rata_nilai || 0).toFixed(1)}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(d.id);
                          setEditNama(d.nama);
                        }}
                        style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid rgba(255,176,74,0.4)", background: "rgba(255,176,74,0.12)", color: "#ffb04a", fontSize: "0.76rem", fontWeight: 700, cursor: "pointer" }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(d.id, d.nama)}
                        style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid rgba(239,68,68,0.4)", background: "rgba(239,68,68,0.12)", color: "#f87171", fontSize: "0.76rem", fontWeight: 700, cursor: "pointer" }}
                      >
                        Hapus
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Daftar Penilaian Masuk dari Anggota */}
      <div style={{ padding: 18, borderRadius: 16, background: "rgba(24,20,18,0.65)", border: "1px solid rgba(255,255,255,0.1)", color: "#f5efe6" }}>
        <h3 style={{ margin: "0 0 6px", fontSize: "1.05rem", fontWeight: 800 }}>
          Daftar Penilaian Masuk ({ratings.length})
        </h3>
        <p style={{ margin: "0 0 12px", fontSize: "0.8rem", color: "#a3978c" }}>
          Seluruh penilaian &amp; alasan yang dikirimkan anggota dari menu Divisi Favorit.
        </p>

        {ratings.length === 0 ? (
          <div style={{ padding: 18, textAlign: "center", color: "#a3978c", fontSize: "0.84rem" }}>
            Belum ada penilaian masuk.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ratings.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: "11px 14px",
                  borderRadius: 10,
                  background: "rgba(0,0,0,0.28)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  <div style={{ fontWeight: 700, fontSize: "0.88rem" }}>
                    {r.nama_member}{" "}
                    <span style={{ fontSize: "0.75rem", color: "#a3978c", fontWeight: 400 }}>
                      ({r.no_anggota})
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.78rem" }}>
                    <span style={{ padding: "2px 8px", borderRadius: 999, background: "rgba(255,176,74,0.14)", color: "#ffb04a", fontWeight: 700 }}>
                      {r.nama_divisi} · {r.tahun}
                    </span>
                    <span style={{ color: "#fbbf24", fontWeight: 800 }}>
                      ★ {r.nilai}/5
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: "0.83rem", color: "#e9dfd2", lineHeight: 1.45 }}>
                  &ldquo;{r.alasan}&rdquo;
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
