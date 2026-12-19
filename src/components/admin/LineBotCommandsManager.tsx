"use client";

import { useState, useEffect, useCallback } from "react";
import styles from "@/app/internal/dashboard-admin-xv7r2q/page.module.css";

interface LineBotCommand {
  id: number;
  keyword: string;
  aliases: string[];
  title: string;
  subtitle: string;
  description: string;
  button_label: string;
  button_url: string;
  header_color: string;
  button_color: string;
  is_active: boolean;
}

const EMPTY_FORM = {
  id: 0,
  keyword: "",
  aliasesText: "",
  title: "",
  subtitle: "Cavallery Bot",
  description: "",
  button_label: "",
  button_url: "https://cavallery.id/",
  header_color: "#FF6B1A",
  button_color: "#FF6B1A",
  is_active: true,
};

export default function LineBotCommandsManager() {
  const [items, setItems] = useState<LineBotCommand[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/line-commands?_t=" + Date.now());
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setItems(json.data);
      }
    } catch {
      showToast("Gagal memuat daftar keyword bot LINE", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item: LineBotCommand) => {
    setForm({
      id: item.id,
      keyword: item.keyword,
      aliasesText: item.aliases.join(", "),
      title: item.title,
      subtitle: item.subtitle,
      description: item.description,
      button_label: item.button_label,
      button_url: item.button_url,
      header_color: item.header_color || "#FF6B1A",
      button_color: item.button_color || "#FF6B1A",
      is_active: item.is_active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.keyword.trim() || !form.title.trim() || !form.button_label.trim() || !form.button_url.trim()) {
      showToast("Keyword, Judul, Label Tombol, dan URL wajib diisi", "error");
      return;
    }

    setSaving(true);
    try {
      const method = form.id ? "PUT" : "POST";
      const aliases = form.aliasesText
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const res = await fetch("/api/admin/line-commands", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          keyword: form.keyword.trim().toLowerCase(),
          aliases: aliases.length > 0 ? aliases : [form.keyword.trim().toLowerCase()],
          title: form.title.trim(),
          subtitle: form.subtitle.trim(),
          description: form.description.trim(),
          button_label: form.button_label.trim(),
          button_url: form.button_url.trim(),
          header_color: form.header_color,
          button_color: form.button_color,
          is_active: form.is_active,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal menyimpan");
      }
      showToast(json.message || "Berhasil disimpan!");
      setModalOpen(false);
      fetchList();
    } catch (err: any) {
      showToast(err?.message || "Gagal menyimpan keyword", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: LineBotCommand) => {
    if (!window.confirm(`Hapus keyword "${item.keyword}"?`)) return;
    try {
      const res = await fetch(`/api/admin/line-commands?id=${item.id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        showToast("Keyword berhasil dihapus");
        fetchList();
      } else {
        showToast(json.message || "Gagal menghapus", "error");
      }
    } catch {
      showToast("Gagal menghapus keyword", "error");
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
          <i className="bx bx-command" style={{ color: "var(--cv-orange)" }} /> Keyword Bot LINE (CRUD)
          <span className={styles.count}>{items.length} Perintah</span>
        </h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className={styles.btnGhost} onClick={fetchList}>
            <i className="bx bx-refresh" /> Refresh
          </button>
          <button type="button" className={styles.btnPrimary} onClick={openAdd}>
            <i className="bx bx-plus" /> Tambah Keyword
          </button>
        </div>
      </div>

      <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--cv-text-mute)" }}>
        Atur kata kunci grup &amp; chat LINE (seperti <strong>kas</strong>, <strong>bayar kas</strong>, <strong>tiket</strong>) beserta link halaman dan tampilan kartu Flex Message-nya.
      </p>

      {loading ? (
        <div className={styles.loadingState}>
          <i className="bx bx-loader-alt bx-spin" /> Memuat keyword bot LINE...
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Pemicu / Alias</th>
                <th>Judul &amp; URL Tujuan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 800, color: "var(--cv-orange)" }}>{item.keyword}</td>
                  <td style={{ fontSize: 12, color: "var(--cv-text-mute)", maxWidth: 220, whiteSpace: "normal" }}>
                    {item.aliases.join(", ")}
                  </td>
                  <td style={{ maxWidth: 280, whiteSpace: "normal" }}>
                    <div style={{ fontWeight: 700, color: "var(--cv-text)" }}>{item.title}</div>
                    <div style={{ fontSize: 11, color: "var(--cv-text-mute)", wordBreak: "break-all" }}>
                      {item.button_url}
                    </div>
                  </td>
                  <td>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 800,
                        background: item.is_active ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
                        color: item.is_active ? "#10b981" : "#ef4444",
                      }}
                    >
                      {item.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className={styles.btnGhost} onClick={() => openEdit(item)}>
                        <i className="bx bx-edit" /> Edit
                      </button>
                      <button
                        type="button"
                        className={styles.btnGhost}
                        style={{ color: "#ef4444" }}
                        onClick={() => handleDelete(item)}
                      >
                        <i className="bx bx-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className={styles.modalOverlay} onClick={() => setModalOpen(false)}>
          <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.formModalHeader}>
              <h3>{form.id ? "Edit Keyword Bot LINE" : "Tambah Keyword Bot LINE"}</h3>
              <button type="button" className={styles.closeX} onClick={() => setModalOpen(false)}>
                <i className="bx bx-x" />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className={styles.formBody}>
                <div className={styles.field}>
                  <label>Keyword Utama</label>
                  <input
                    value={form.keyword}
                    onChange={(e) => setForm({ ...form, keyword: e.target.value })}
                    placeholder="Contoh: tiket"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label>Daftar Kata Pemicu / Alias (pisahkan dengan koma)</label>
                  <input
                    value={form.aliasesText}
                    onChange={(e) => setForm({ ...form, aliasesText: e.target.value })}
                    placeholder="Contoh: tiket, !tiket, /tiket, helpdesk"
                  />
                </div>
                <div className={styles.field}>
                  <label>Judul Kartu Balasan</label>
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Contoh: Helpdesk & Tiket IT Cavallery"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label>Subjudul Header</label>
                  <input
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                    placeholder="Contoh: Divisi IT & Webmaster"
                  />
                </div>
                <div className={styles.field}>
                  <label>Deskripsi Pesan</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Penjelasan singkat yang tampil di kartu LINE..."
                  />
                </div>
                <div className={styles.field}>
                  <label>Label Tombol</label>
                  <input
                    value={form.button_label}
                    onChange={(e) => setForm({ ...form, button_label: e.target.value })}
                    placeholder="Contoh: Buka Halaman Helpdesk"
                    required
                  />
                </div>
                <div className={styles.field}>
                  <label>URL Tujuan Tombol</label>
                  <input
                    type="url"
                    value={form.button_url}
                    onChange={(e) => setForm({ ...form, button_url: e.target.value })}
                    placeholder="https://cavallery.id/helpdesk"
                    required
                  />
                </div>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span>Aktifkan keyword ini di Bot LINE</span>
                </label>
              </div>
              <div className={styles.formFooter}>
                <button type="button" className={styles.btnGhost} onClick={() => setModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className={styles.btnPrimary} disabled={saving}>
                  {saving ? "Menyimpan..." : "Simpan Keyword"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
