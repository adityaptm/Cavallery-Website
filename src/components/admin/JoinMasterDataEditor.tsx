"use client";

import { useState, useEffect, useCallback } from "react";
import {
  DEFAULT_JOIN_PAGE_MASTER_DATA,
  type JoinPageMasterData,
} from "@/lib/joinPageDefaults";
import { OPREC_ROLE_OPTIONS } from "@/lib/oprecAdminQuestions";
import DivisiMasterManager from "@/components/admin/DivisiMasterManager";

export default function JoinMasterDataEditor({
  onToast,
}: {
  onToast?: (msg: string, type?: "success" | "error") => void;
}) {
  const [data, setData] = useState<JoinPageMasterData>(DEFAULT_JOIN_PAGE_MASTER_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [section, setSection] = useState<"requirements" | "divisions" | "steps" | "faq">(
    "requirements"
  );

  const notify = (msg: string, type: "success" | "error" = "success") => {
    if (onToast) onToast(msg, type);
  };

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/recruitment-master-data?_t=" + Date.now());
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch {
      notify("Gagal memuat master data /join", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/recruitment-master-data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal menyimpan");
      }
      notify("Master data halaman /join berhasil disimpan!");
    } catch (err: any) {
      notify(err?.message || "Gagal menyimpan master data", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!window.confirm("Kembalikan seluruh isi Master Data halaman /join ke setelan bawaan?")) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/recruitment-master-data", { method: "POST" });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        notify("Master data dikembalikan ke bawaan!");
      }
    } catch {
      notify("Gagal reset master data", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 12px",
    borderRadius: 8,
    background: "rgba(12, 10, 9, 0.7)",
    border: "1px solid rgba(245, 239, 230, 0.16)",
    color: "#f5efe6",
    fontSize: "0.86rem",
  };

  if (loading) {
    return (
      <div style={{ padding: "36px 0", textAlign: "center", color: "var(--cv-orange, #ff6b1a)" }}>
        <i className="bx bx-loader-alt bx-spin" style={{ fontSize: "2rem" }} />
        <p style={{ marginTop: 8, fontSize: "0.9rem" }}>Memuat Master Data Halaman /join...</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Header & Save Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          padding: "14px 18px",
          borderRadius: 14,
          background: "rgba(24, 20, 18, 0.65)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: "1rem", color: "#f5efe6" }}>
            Master Data Informasi Halaman /join
          </div>
          <div style={{ fontSize: "0.8rem", color: "#a3978c", marginTop: 2 }}>
            Kelola Syarat Pendaftaran, Daftar Divisi, Alur Seleksi (6 Tahap), dan FAQ yang tampil di cavallery.id/join.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleResetDefault}
            disabled={saving}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid rgba(255,255,255,0.16)",
              background: "transparent",
              color: "#a3978c",
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Reset Bawaan
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: "9px 18px",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg, #ff6b1a, #d9500b)",
              color: "#fff",
              fontSize: "0.85rem",
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <i className="bx bx-save" /> {saving ? "Menyimpan..." : "Simpan Master Data"}
          </button>
        </div>
      </div>

      {/* Section Switcher */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[
          { key: "requirements", label: `Syarat (${data.requirements.length})` },
          { key: "divisions", label: `Divisi (${data.divisions.length})` },
          { key: "steps", label: `Alur Seleksi (${data.selectionSteps.length})` },
          { key: "faq", label: `FAQ (${data.faqGroups.length} Kategori)` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSection(t.key as any)}
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              border:
                section === t.key
                  ? "1.5px solid #ff6b1a"
                  : "1px solid rgba(255,255,255,0.14)",
              background:
                section === t.key ? "rgba(255, 107, 26, 0.16)" : "rgba(24, 20, 18, 0.6)",
              color: section === t.key ? "#ff6b1a" : "#f5efe6",
              fontWeight: 700,
              fontSize: "0.82rem",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. SYARAT PENDAFTARAN */}
      {section === "requirements" && (
        <div
          style={{
            padding: 18,
            borderRadius: 14,
            background: "rgba(24, 20, 18, 0.6)",
            border: "1px solid rgba(255,255,255,0.1)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ paddingBottom: 12, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: "#ff6b1a", marginBottom: 6 }}>
              Judul Rekrutmen Admin (tampil di kartu Admin /join)
            </label>
            <input
              type="text"
              placeholder="Contoh: Join Admin Pengurus Cavallery 2027"
              value={data.adminTitle || ""}
              style={{ ...inputStyle, marginBottom: 12 }}
              onChange={(e) => setData({ ...data, adminTitle: e.target.value })}
            />
            <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, color: "#ff6b1a", marginBottom: 6 }}>
              Nominal Kas Minimum (Opsional — tampil pada syarat nomor 4 jika diisi)
            </label>
            <input
              type="text"
              placeholder="Contoh: Rp 15.000/bulan (kosongkan jika akan diinformasikan pengurus)"
              value={data.kasNominalNote || ""}
              style={inputStyle}
              onChange={(e) => setData({ ...data, kasNominalNote: e.target.value })}
            />
          </div>
          {(
            [
              { key: "adminRequirements", title: "Syarat Pendaftaran Admin Cavallery" },
              { key: "memberRequirements", title: "Syarat Pendaftaran Member Cavallery" },
              { key: "volunteerRequirements", title: "Syarat Pendaftaran Volunteer Cavallery" },
            ] as const
          ).map((grp) => {
            const list = data[grp.key] || [];
            return (
              <div
                key={grp.key}
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "rgba(0,0,0,0.22)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: "0.88rem", color: "#ff6b1a" }}>
                  {grp.title}
                </div>
                {list.map((req, idx) => (
                  <div key={idx} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ color: "#ff6b1a", fontWeight: 800, width: 24 }}>{idx + 1}.</span>
                    <input
                      type="text"
                      value={req}
                      style={inputStyle}
                      onChange={(e) => {
                        const next = [...list];
                        next[idx] = e.target.value;
                        setData({ ...data, [grp.key]: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          [grp.key]: list.filter((_, i) => i !== idx),
                        })
                      }
                      style={{
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: "1px solid rgba(239,68,68,0.3)",
                        background: "rgba(239,68,68,0.12)",
                        color: "#ef4444",
                        cursor: "pointer",
                      }}
                      title="Hapus syarat"
                    >
                      <i className="bx bx-trash" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setData({ ...data, [grp.key]: [...list, ""] })}
                  style={{
                    alignSelf: "flex-start",
                    marginTop: 4,
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px dashed #ff6b1a",
                    background: "rgba(255,107,26,0.08)",
                    color: "#ff6b1a",
                    fontWeight: 700,
                    fontSize: "0.78rem",
                    cursor: "pointer",
                  }}
                >
                  + Tambah {grp.title}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. DIVISI & SUB-DIVISI */}
      {section === "divisions" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <DivisiMasterManager />
          {/* Enable / Disable Dropdown Divisi Oprec */}
          <div
            style={{
              padding: 16,
              borderRadius: 14,
              background: "rgba(24, 20, 18, 0.72)",
              border: "1px solid rgba(255, 107, 26, 0.28)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "#f5efe6" }}>
                Status Buka / Tutup Pilihan Dropdown Divisi
              </div>
              <div style={{ fontSize: "0.78rem", color: "#a3978c", marginTop: 2 }}>
                Nonaktifkan peran yang sedang tidak dibuka (misalnya <strong>Web Developer</strong>) agar tidak muncul di dropdown form <code>/join</code> maupun dashboard user kas. Jangan lupa klik <strong>Simpan Master Data</strong>.
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {OPREC_ROLE_OPTIONS.map((roleName) => {
                const disabledList = Array.isArray(data.disabledRoles) ? data.disabledRoles : [];
                const isDisabled = disabledList.includes(roleName);
                return (
                  <button
                    key={roleName}
                    type="button"
                    onClick={() => {
                      const nextDisabled = isDisabled
                        ? disabledList.filter((r) => r !== roleName)
                        : [...disabledList, roleName];
                      setData({ ...data, disabledRoles: nextDisabled });
                    }}
                    style={{
                      padding: "7px 12px",
                      borderRadius: 999,
                      border: isDisabled
                        ? "1px solid rgba(239, 68, 68, 0.45)"
                        : "1px solid rgba(16, 185, 129, 0.45)",
                      background: isDisabled
                        ? "rgba(239, 68, 68, 0.14)"
                        : "rgba(16, 185, 129, 0.14)",
                      color: isDisabled ? "#f87171" : "#34d399",
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                    title={isDisabled ? "Klik untuk membuka kembali divisi ini" : "Klik untuk menonaktifkan divisi ini"}
                  >
                    <i className={`bx ${isDisabled ? "bx-block" : "bx-check-circle"}`} />
                    <span>{roleName}</span>
                    <span style={{ opacity: 0.75, fontSize: "0.7rem" }}>
                      ({isDisabled ? "Tutup" : "Buka"})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {data.divisions.map((div, idx) => (
            <div
              key={div.id || idx}
              style={{
                padding: 16,
                borderRadius: 14,
                background: "rgba(24, 20, 18, 0.6)",
                border: "1px solid rgba(255,255,255,0.1)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10 }}>
                <input
                  type="text"
                  placeholder="Nama Divisi"
                  value={div.name}
                  style={inputStyle}
                  onChange={(e) => {
                    const next = [...data.divisions];
                    next[idx] = { ...div, name: e.target.value };
                    setData({ ...data, divisions: next });
                  }}
                />
                <input
                  type="text"
                  placeholder="Ringkasan singkat"
                  value={div.summary}
                  style={inputStyle}
                  onChange={(e) => {
                    const next = [...data.divisions];
                    next[idx] = { ...div, summary: e.target.value };
                    setData({ ...data, divisions: next });
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      ...data,
                      divisions: data.divisions.filter((_, i) => i !== idx),
                    })
                  }
                  style={{
                    padding: "8px 10px",
                    borderRadius: 8,
                    border: "1px solid rgba(239,68,68,0.3)",
                    background: "rgba(239,68,68,0.12)",
                    color: "#ef4444",
                    cursor: "pointer",
                  }}
                >
                  <i className="bx bx-trash" />
                </button>
              </div>

              <input
                type="text"
                placeholder="Sub-divisi (pisahkan dengan koma)"
                value={div.subDivisions.join(", ")}
                style={inputStyle}
                onChange={(e) => {
                  const next = [...data.divisions];
                  next[idx] = {
                    ...div,
                    subDivisions: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  setData({ ...data, divisions: next });
                }}
              />

              <textarea
                rows={2}
                placeholder="Deskripsi tugas divisi..."
                value={div.tasks || ""}
                style={inputStyle}
                onChange={(e) => {
                  const next = [...data.divisions];
                  next[idx] = { ...div, tasks: e.target.value };
                  setData({ ...data, divisions: next });
                }}
              />

              <textarea
                rows={2}
                placeholder="Yang kami lihat (ramah pemula)..."
                value={div.whatWeLookFor || ""}
                style={inputStyle}
                onChange={(e) => {
                  const next = [...data.divisions];
                  next[idx] = { ...div, whatWeLookFor: e.target.value };
                  setData({ ...data, divisions: next });
                }}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                divisions: [
                  ...data.divisions,
                  {
                    id: `div-${Date.now()}`,
                    name: "Divisi Baru",
                    summary: "Deskripsi singkat",
                    subDivisions: ["Sub-divisi 1"],
                    tasks: "",
                    whatWeLookFor: "",
                  },
                ],
              })
            }
            style={{
              alignSelf: "flex-start",
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px dashed #ff6b1a",
              background: "rgba(255,107,26,0.08)",
              color: "#ff6b1a",
              fontWeight: 700,
              fontSize: "0.82rem",
              cursor: "pointer",
            }}
          >
            + Tambah Divisi
          </button>
        </div>
      )}

      {/* 3. ALUR SELEKSI */}
      {section === "steps" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {data.selectionSteps.map((st, idx) => (
            <div
              key={idx}
              style={{
                padding: 16,
                borderRadius: 14,
                background: "rgba(24, 20, 18, 0.6)",
                border: "1px solid rgba(255,255,255,0.1)",
                display: "grid",
                gridTemplateColumns: "60px 1fr 1fr",
                gap: 10,
              }}
            >
              <input
                type="text"
                placeholder="Class Boxicon (mis. bx bx-edit-alt)"
                value={st.icon}
                style={{ ...inputStyle, textAlign: "center" }}
                onChange={(e) => {
                  const next = [...data.selectionSteps];
                  next[idx] = { ...st, icon: e.target.value };
                  setData({ ...data, selectionSteps: next });
                }}
              />
              <input
                type="text"
                placeholder="Label Tahap (mis. Tahap 1 · Website)"
                value={st.stageLabel}
                style={inputStyle}
                onChange={(e) => {
                  const next = [...data.selectionSteps];
                  next[idx] = { ...st, stageLabel: e.target.value };
                  setData({ ...data, selectionSteps: next });
                }}
              />
              <input
                type="text"
                placeholder="Judul Tahap"
                value={st.title}
                style={inputStyle}
                onChange={(e) => {
                  const next = [...data.selectionSteps];
                  next[idx] = { ...st, title: e.target.value };
                  setData({ ...data, selectionSteps: next });
                }}
              />
              <input
                type="text"
                placeholder="Deskripsi"
                value={st.description}
                style={{ ...inputStyle, gridColumn: "1 / 3" }}
                onChange={(e) => {
                  const next = [...data.selectionSteps];
                  next[idx] = { ...st, description: e.target.value };
                  setData({ ...data, selectionSteps: next });
                }}
              />
              <input
                type="text"
                placeholder="Aksi pendaftar (Kamu: ...)"
                value={st.userAction}
                style={inputStyle}
                onChange={(e) => {
                  const next = [...data.selectionSteps];
                  next[idx] = { ...st, userAction: e.target.value };
                  setData({ ...data, selectionSteps: next });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* 4. FAQ */}
      {section === "faq" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {data.faqGroups.map((group, gIdx) => (
            <div
              key={group.id || gIdx}
              style={{
                padding: 16,
                borderRadius: 14,
                background: "rgba(24, 20, 18, 0.6)",
                border: "1px solid rgba(255,255,255,0.1)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <input
                type="text"
                value={group.categoryTitle}
                style={{ ...inputStyle, fontWeight: 800, color: "#ff6b1a" }}
                onChange={(e) => {
                  const next = [...data.faqGroups];
                  next[gIdx] = { ...group, categoryTitle: e.target.value };
                  setData({ ...data, faqGroups: next });
                }}
              />

              {group.items.map((item, qIdx) => (
                <div
                  key={qIdx}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: "rgba(0,0,0,0.25)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      placeholder="Pertanyaan"
                      value={item.question}
                      style={{ ...inputStyle, fontWeight: 700 }}
                      onChange={(e) => {
                        const next = [...data.faqGroups];
                        const nextItems = [...group.items];
                        nextItems[qIdx] = { ...item, question: e.target.value };
                        next[gIdx] = { ...group, items: nextItems };
                        setData({ ...data, faqGroups: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...data.faqGroups];
                        next[gIdx] = {
                          ...group,
                          items: group.items.filter((_, i) => i !== qIdx),
                        };
                        setData({ ...data, faqGroups: next });
                      }}
                      style={{
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid rgba(239,68,68,0.3)",
                        background: "rgba(239,68,68,0.12)",
                        color: "#ef4444",
                        cursor: "pointer",
                      }}
                    >
                      <i className="bx bx-trash" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Jawaban"
                    value={item.answer}
                    style={inputStyle}
                    onChange={(e) => {
                      const next = [...data.faqGroups];
                      const nextItems = [...group.items];
                      nextItems[qIdx] = { ...item, answer: e.target.value };
                      next[gIdx] = { ...group, items: nextItems };
                      setData({ ...data, faqGroups: next });
                    }}
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const next = [...data.faqGroups];
                  next[gIdx] = {
                    ...group,
                    items: [...group.items, { question: "", answer: "" }],
                  };
                  setData({ ...data, faqGroups: next });
                }}
                style={{
                  alignSelf: "flex-start",
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "1px dashed #ff6b1a",
                  background: "rgba(255,107,26,0.08)",
                  color: "#ff6b1a",
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                + Tambah Pertanyaan di {group.categoryTitle}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
