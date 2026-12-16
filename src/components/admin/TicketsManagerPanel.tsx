"use client";

import { useState, useEffect, useCallback } from "react";
import styles from "@/app/internal/dashboard-admin-xv7r2q/page.module.css";

interface TicketItem {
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
}

const STATUS_OPTIONS = ["Pending", "Diproses", "Selesai", "Ditolak"];

function statusColors(status: string) {
  const s = (status || "Pending").toLowerCase();
  if (s === "selesai") return { color: "#10b981", bg: "rgba(16, 185, 129, 0.15)" };
  if (s === "diproses") return { color: "#3b82f6", bg: "rgba(59, 130, 246, 0.15)" };
  if (s === "ditolak") return { color: "#ef4444", bg: "rgba(239, 68, 68, 0.15)" };
  return { color: "#f59e0b", bg: "rgba(245, 158, 11, 0.15)" };
}

export default function TicketsManagerPanel() {
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<TicketItem | null>(null);
  const [editStatus, setEditStatus] = useState("Pending");
  const [editFeedback, setEditFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tickets?_t=" + Date.now());
      const json = await res.json();
      if (Array.isArray(json)) {
        setTickets(json);
      } else if (json.data && Array.isArray(json.data)) {
        setTickets(json.data);
      }
    } catch {
      showToast("Gagal memuat tiket", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const filtered = tickets.filter((t) => {
    const matchStatus =
      statusFilter === "all" || (t.status || "Pending").toLowerCase() === statusFilter.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      (t.name || "").toLowerCase().includes(q) ||
      (t.no_anggota || "").toLowerCase().includes(q) ||
      (t.kategori || "").toLowerCase().includes(q) ||
      (t.pesan || "").toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const openModal = (t: TicketItem) => {
    setSelected(t);
    setEditStatus(t.status || "Pending");
    setEditFeedback(t.feedback || "");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          status: editStatus,
          feedback: editFeedback.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.status) {
        throw new Error(json.message || "Gagal memperbarui tiket");
      }
      showToast("Status & feedback tiket berhasil disimpan!");
      setSelected(null);
      fetchTickets();
    } catch (err: any) {
      showToast(err?.message || "Gagal menyimpan", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: TicketItem) => {
    if (!window.confirm(`Hapus tiket dari ${t.name}?`)) return;
    try {
      const res = await fetch(`/api/tickets?id=${t.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.status) {
        showToast("Tiket dihapus");
        fetchTickets();
      } else {
        showToast(json.message || "Gagal menghapus", "error");
      }
    } catch {
      showToast("Gagal menghapus tiket", "error");
    }
  };

  return (
    <div className={styles.sectionWrap}>
      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            zIndex: 99999,
            padding: "12px 18px",
            borderRadius: 12,
            background: toast.type === "error" ? "#7f1d1d" : "#064e3b",
            border: `1px solid ${toast.type === "error" ? "#ef4444" : "#10b981"}`,
            color: "#fff",
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {toast.msg}
        </div>
      )}

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>
          <i className="bx bx-receipt" style={{ color: "var(--cv-orange)" }} /> Tickets &amp; Kritik Saran
          <span className={styles.count}>{tickets.length} Tiket</span>
        </h2>
        <button className={styles.btnGhost} onClick={fetchTickets}>
          <i className="bx bx-refresh" /> Refresh
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Cari nama, no anggota, kategori, pesan..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            minWidth: 240,
            flex: 1,
            maxWidth: 340,
            padding: "8px 12px",
            background: "var(--adm-surface)",
            border: "1px solid var(--adm-border)",
            borderRadius: 8,
            color: "var(--cv-text)",
            fontSize: 13,
          }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: "8px 12px",
            background: "var(--cv-ink-1)",
            border: "1px solid var(--cv-line-strong)",
            borderRadius: 8,
            color: "var(--cv-text)",
            fontSize: 13,
          }}
        >
          <option value="all">Semua Status</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className={styles.loadingState}>
          <i className="bx bx-loader-alt bx-spin" /> Memuat tiket...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--cv-text-mute)" }}>
          Tidak ada tiket ditemukan.
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Pengirim</th>
                <th>Kategori</th>
                <th>Pesan</th>
                <th>Status</th>
                <th>Feedback Admin</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const sc = statusColors(t.status);
                return (
                  <tr key={t.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--cv-text)" }}>{t.name}</div>
                      <div style={{ fontSize: 11, color: "var(--cv-orange)" }}>{t.no_anggota || "-"}</div>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "rgba(255, 107, 26, 0.15)",
                          color: "var(--cv-orange)",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {t.kategori}
                      </span>
                    </td>
                    <td style={{ maxWidth: 260, fontSize: 12, color: "var(--cv-text-mute)" }}>
                      {t.pesan}
                    </td>
                    <td>
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          background: sc.bg,
                          color: sc.color,
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        {t.status || "Pending"}
                      </span>
                    </td>
                    <td style={{ maxWidth: 220, fontSize: 12, color: "var(--cv-text-mute)" }}>
                      {t.feedback || "—"}
                    </td>
                    <td style={{ fontSize: 12, color: "var(--cv-text-mute)", whiteSpace: "nowrap" }}>
                      {t.date || "-"}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className={styles.btnGhost}
                          onClick={() => openModal(t)}
                        >
                          <i className="bx bx-edit" /> Balas
                        </button>
                        <button
                          type="button"
                          className={styles.btnGhost}
                          style={{ color: "#ef4444" }}
                          onClick={() => handleDelete(t)}
                        >
                          <i className="bx bx-trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.75)",
            zIndex: 99998,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            style={{
              background: "var(--adm-surface)",
              border: "1px solid var(--adm-border)",
              borderRadius: 16,
              width: "100%",
              maxWidth: 520,
              padding: 24,
              color: "var(--cv-text)",
            }}
          >
            <h3 style={{ margin: "0 0 12px", fontSize: "1.1rem", fontWeight: 800 }}>
              Tanggapi Tiket #{selected.id}
            </h3>
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: "rgba(255,255,255,0.04)",
                marginBottom: 14,
                fontSize: 13,
              }}
            >
              <div>
                <strong>{selected.name}</strong> ({selected.no_anggota}) • {selected.kategori}
              </div>
              <p style={{ margin: "6px 0 0", color: "var(--cv-text-mute)", whiteSpace: "pre-wrap" }}>
                {selected.pesan}
              </p>
            </div>

            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Status Tiket
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    background: "var(--cv-ink-1)",
                    border: "1px solid var(--adm-border)",
                    color: "var(--cv-text)",
                    fontSize: 13,
                  }}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Feedback Admin (tampil di Dashboard User)
                </label>
                <textarea
                  rows={4}
                  value={editFeedback}
                  onChange={(e) => setEditFeedback(e.target.value)}
                  placeholder="Tulis tanggapan atau tindak lanjut untuk anggota..."
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    background: "var(--cv-ink-1)",
                    border: "1px solid var(--adm-border)",
                    color: "var(--cv-text)",
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className={styles.btnGhost} onClick={() => setSelected(null)}>
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: "9px 18px",
                    borderRadius: 8,
                    border: "none",
                    background: "var(--cv-orange)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  {saving ? "Menyimpan..." : "Simpan Tanggapan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
