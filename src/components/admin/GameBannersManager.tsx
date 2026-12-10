"use client";

import { useState, useEffect, useCallback } from "react";
import styles from "@/app/internal/dashboard-admin-xv7r2q/page.module.css";

interface GameBannerItem {
  slug: string;
  title: string;
  category: string;
  defaultBanner: string;
  bannerUrl: string;
  isCustom: boolean;
  playCount: number;
}

export default function GameBannersManager() {
  const [games, setGames] = useState<GameBannerItem[]>([]);
  const [draftUrls, setDraftUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingSlug, setSavingSlug] = useState<string | null>(null);
  const [uploadingSlug, setUploadingSlug] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/game-banners?_t=" + Date.now());
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setGames(json.data);
        const drafts: Record<string, string> = {};
        for (const item of json.data) {
          drafts[item.slug] = item.bannerUrl || "";
        }
        setDraftUrls(drafts);
      } else {
        showToast(json.message || "Gagal memuat banner game", "error");
      }
    } catch {
      showToast("Gagal terhubung ke server", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const handleSave = async (slug: string, customUrl?: string) => {
    const urlToSave = customUrl !== undefined ? customUrl : (draftUrls[slug] || "").trim();
    setSavingSlug(slug);
    try {
      const res = await fetch("/api/admin/game-banners", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, bannerUrl: urlToSave }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || "Gagal menyimpan banner", "error");
      } else {
        showToast(json.message || "Banner berhasil disimpan!");
        fetchBanners();
      }
    } catch {
      showToast("Terjadi kesalahan koneksi", "error");
    } finally {
      setSavingSlug(null);
    }
  };

  const handleUploadFile = async (slug: string, file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("File harus berupa gambar (JPG, PNG, WebP)", "error");
      return;
    }
    setUploadingSlug(slug);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.status || !json.url) {
        throw new Error(json.message || "Gagal mengunggah gambar");
      }
      setDraftUrls((prev) => ({ ...prev, [slug]: json.url }));
      await handleSave(slug, json.url);
    } catch (err: any) {
      showToast(err?.message || "Gagal mengunggah banner", "error");
    } finally {
      setUploadingSlug(null);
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
            boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          }}
        >
          {toast.msg}
        </div>
      )}

      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>
          <i className="bx bx-joystick" style={{ color: "var(--cv-orange)" }} /> Media Banner #GameRine
          <span className={styles.count}>{games.length} Game</span>
        </h2>
        <button className={styles.btnGhost} onClick={fetchBanners} title="Refresh">
          <i className="bx bx-refresh" /> Refresh
        </button>
      </div>

      <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--cv-text-mute)" }}>
        Kelola gambar banner / thumbnail yang tampil pada katalog halaman <strong>/games</strong>, serta pantau jumlah total sesi bermain tercatat di database.
      </p>

      {loading ? (
        <div className={styles.loadingState}>
          <i className="bx bx-loader-alt bx-spin" /> Memuat daftar banner game...
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: 16,
          }}
        >
          {games.map((g) => {
            const currentDraft = draftUrls[g.slug] ?? g.bannerUrl;
            const isSaving = savingSlug === g.slug;
            const isUploading = uploadingSlug === g.slug;

            return (
              <div
                key={g.slug}
                style={{
                  background: "var(--adm-surface)",
                  border: "1px solid var(--adm-border)",
                  borderRadius: 16,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* 16:9 Banner Preview */}
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    aspectRatio: "16 / 9",
                    background: "#0c0a09",
                    overflow: "hidden",
                  }}
                >
                  <img
                    src={currentDraft || g.defaultBanner}
                    alt={g.title}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: 10,
                      left: 10,
                      display: "flex",
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        background: "rgba(0,0,0,0.7)",
                        color: "var(--cv-orange)",
                        fontSize: 11,
                        fontWeight: 800,
                      }}
                    >
                      {g.category}
                    </span>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        background: "rgba(0,0,0,0.7)",
                        color: "#10b981",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      <i className="bx bx-play-circle" /> {g.playCount.toLocaleString("id-ID")}x dimainkan
                    </span>
                  </div>
                </div>

                {/* Controls */}
                <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: "var(--cv-text)" }}>
                      {g.title}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--cv-text-mute)", fontFamily: "monospace" }}>
                      /{g.slug}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "var(--cv-text-mute)", marginBottom: 4 }}>
                      URL Banner (16:9 disarankan)
                    </label>
                    <input
                      type="text"
                      value={currentDraft}
                      onChange={(e) =>
                        setDraftUrls((prev) => ({ ...prev, [g.slug]: e.target.value }))
                      }
                      placeholder="https://... atau /play/..."
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: "var(--cv-ink-1)",
                        border: "1px solid var(--adm-border)",
                        color: "var(--cv-text)",
                        fontSize: 12,
                      }}
                    />
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 2 }}>
                    <label
                      style={{
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "1px solid var(--adm-border)",
                        background: "rgba(255,255,255,0.04)",
                        color: "var(--cv-text)",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: isUploading ? "wait" : "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <i className={isUploading ? "bx bx-loader-alt bx-spin" : "bx bx-upload"} />
                      {isUploading ? "Mengunggah..." : "Upload Gambar"}
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadFile(g.slug, f);
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSave(g.slug)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: 8,
                        border: "none",
                        background: "var(--cv-orange)",
                        color: "#fff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <i className="bx bx-save" />
                      {isSaving ? "Menyimpan..." : "Simpan"}
                    </button>

                    {g.isCustom && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleSave(g.slug, "")}
                        className={styles.btnGhost}
                        style={{ fontSize: 12 }}
                        title="Kembalikan ke banner bawaan"
                      >
                        Reset Default
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
