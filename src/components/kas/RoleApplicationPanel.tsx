"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  OPREC_GENERAL_QUESTIONS,
  OPREC_ADMIN_DIVISIONS,
  type OprecQuestionItem,
} from "@/lib/oprecAdminQuestions";

interface RoleApplication {
  id: number;
  role_type: "admin" | "volunteer";
  divisi: string | null;
  alasan: string;
  pengalaman: string | null;
  ketersediaan: string | null;
  portofolio_url: string | null;
  answers_json?: string | null;
  status: "diproses" | "diterima" | "ditolak";
  feedback: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

const VOLUNTEER_DIVISIONS = [
  "Project & Dekorasi Lapangan",
  "Dokumentasi & Media Event",
  "Logistik & Perlengkapan Theater",
  "Lainnya / Fleksibel",
];

const STATUS_META: Record<
  RoleApplication["status"],
  { label: string; icon: string; color: string; bg: string; border: string }
> = {
  diproses: {
    label: "Diproses",
    icon: "bx-time-five",
    color: "#f59e0b",
    bg: "rgba(245, 158, 11, 0.14)",
    border: "rgba(245, 158, 11, 0.35)",
  },
  diterima: {
    label: "Diterima",
    icon: "bx-check-circle",
    color: "#10b981",
    bg: "rgba(16, 185, 129, 0.14)",
    border: "rgba(16, 185, 129, 0.35)",
  },
  ditolak: {
    label: "Ditolak",
    icon: "bx-x-circle",
    color: "#ef4444",
    bg: "rgba(239, 68, 68, 0.14)",
    border: "rgba(239, 68, 68, 0.35)",
  },
};

export default function RoleApplicationPanel({
  sessionUser,
  styles,
  initialDivision = "",
}: {
  sessionUser: any;
  styles: Record<string, string>;
  initialDivision?: string;
}) {
  const [applications, setApplications] = useState<RoleApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const cardTopRef = useRef<HTMLDivElement>(null);

  // Form state
  const [roleType, setRoleType] = useState<"admin" | "volunteer">("admin");
  const [adminStep, setAdminStep] = useState<number>(0); // 0: Pilih Divisi, 1: Bagian A (Umum), 2: Bagian B (Khusus Divisi)
  const [adminDivisi, setAdminDivisi] = useState(
    initialDivision && OPREC_ADMIN_DIVISIONS.some((d) => d.id === initialDivision)
      ? initialDivision
      : OPREC_ADMIN_DIVISIONS[0].id
  );
  const [adminAnswers, setAdminAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialDivision && OPREC_ADMIN_DIVISIONS.some((d) => d.id === initialDivision)) {
      setRoleType("admin");
      setAdminDivisi(initialDivision);
    }
  }, [initialDivision]);

  // Volunteer form state
  const [volDivisi, setVolDivisi] = useState(VOLUNTEER_DIVISIONS[0]);
  const [alasan, setAlasan] = useState("");
  const [pengalaman, setPengalaman] = useState("");
  const [ketersediaan, setKetersediaan] = useState("");
  const [portofolioUrl, setPortofolioUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const selectedAdminSpec =
    OPREC_ADMIN_DIVISIONS.find((d) => d.id === adminDivisi) || OPREC_ADMIN_DIVISIONS[0];

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/role-applications?_t=" + Date.now());
      const json = await res.json();
      if (json.status && Array.isArray(json.data)) {
        setApplications(json.data);
      }
    } catch {
      console.error("Gagal memuat pendaftaran admin/volunteer");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const hasPendingForSelected = applications.some(
    (app) => app.role_type === roleType && app.status === "diproses"
  );

  const handleCancelApplication = async (id: number) => {
    if (!window.confirm("Batalkan dan hapus pengajuan ini?")) return;
    try {
      const res = await fetch(`/api/role-applications?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.status) {
        setAlert({ type: "success", msg: "Pengajuan berhasil dihapus." });
        fetchApplications();
      } else {
        setAlert({ type: "error", msg: json.message || "Gagal menghapus pengajuan." });
      }
    } catch {
      setAlert({ type: "error", msg: "Terjadi kesalahan koneksi." });
    }
  };

  const handleAdminAnswerChange = (fieldKey: string, val: string) => {
    setAdminAnswers((prev) => ({ ...prev, [fieldKey]: val }));
  };

  const scrollCardTop = () => {
    cardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validateAdminStep = (step: number): boolean => {
    if (step === 1) {
      for (const q of OPREC_GENERAL_QUESTIONS) {
        const val = (adminAnswers[q.field_key] || "").trim();
        if (q.is_required && val.length < 3) {
          setAlert({
            type: "error",
            msg: `Mohon isi jawaban untuk: "${q.label}"`,
          });
          return false;
        }
      }
    }
    if (step === 2) {
      for (const q of selectedAdminSpec.questions) {
        const val = (adminAnswers[q.field_key] || "").trim();
        if (q.is_required && val.length < 3) {
          setAlert({
            type: "error",
            msg: `Mohon isi jawaban untuk: "${q.label}"`,
          });
          return false;
        }
      }
    }
    return true;
  };

  const handleAdminNext = () => {
    setAlert(null);
    if (!validateAdminStep(adminStep)) return;
    setAdminStep((s) => Math.min(2, s + 1));
    scrollCardTop();
  };

  const handleAdminPrev = () => {
    setAlert(null);
    setAdminStep((s) => Math.max(0, s - 1));
    scrollCardTop();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (roleType === "admin") {
      if (adminStep < 2) {
        handleAdminNext();
        return;
      }

      if (!validateAdminStep(1) || !validateAdminStep(2)) return;

      const structuredAnswers = {
        divisi: selectedAdminSpec.label,
        umum: OPREC_GENERAL_QUESTIONS.map((q) => ({
          field_key: q.field_key,
          question: q.label,
          answer: (adminAnswers[q.field_key] || "").trim(),
        })),
        khusus: selectedAdminSpec.questions.map((q) => ({
          field_key: q.field_key,
          question: q.label,
          answer: (adminAnswers[q.field_key] || "").trim(),
        })),
      };

      const mainMotivation =
        (adminAnswers[OPREC_GENERAL_QUESTIONS[0].field_key] || "").trim() ||
        `Pendaftaran Admin Divisi ${selectedAdminSpec.label}`;

      setSubmitting(true);
      try {
        const res = await fetch("/api/role-applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role_type: "admin",
            divisi: selectedAdminSpec.label,
            alasan: mainMotivation,
            pengalaman: (adminAnswers[OPREC_GENERAL_QUESTIONS[1].field_key] || "").trim(),
            ketersediaan: (adminAnswers[OPREC_GENERAL_QUESTIONS[3].field_key] || "").trim(),
            portofolio_url: portofolioUrl.trim(),
            answers_json: structuredAnswers,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.status) {
          setAlert({ type: "error", msg: json.message || "Gagal mengirim pendaftaran." });
        } else {
          setAlert({
            type: "success",
            msg: json.message || "Pendaftaran Admin berhasil dikirim!",
          });
          setAdminAnswers({});
          setPortofolioUrl("");
          setAdminStep(0);
          fetchApplications();
        }
      } catch (err: any) {
        setAlert({ type: "error", msg: err?.message || "Terjadi kesalahan koneksi." });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Volunteer flow
    if (alasan.trim().length < 15) {
      setAlert({
        type: "error",
        msg: "Mohon tulis alasan mendaftar minimal 15 karakter.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/role-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role_type: "volunteer",
          divisi: volDivisi,
          alasan: alasan.trim(),
          pengalaman: pengalaman.trim(),
          ketersediaan: ketersediaan.trim(),
          portofolio_url: portofolioUrl.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.status) {
        setAlert({
          type: "error",
          msg: json.message || "Gagal mengirim pendaftaran.",
        });
      } else {
        setAlert({
          type: "success",
          msg: json.message || "Pendaftaran Volunteer berhasil dikirim!",
        });
        setAlasan("");
        setPengalaman("");
        setKetersediaan("");
        setPortofolioUrl("");
        fetchApplications();
      }
    } catch (err: any) {
      setAlert({
        type: "error",
        msg: err?.message || "Terjadi kesalahan koneksi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const ADMIN_STEP_TITLES = [
    "Pilih Divisi",
    "Bagian A: Pertanyaan Umum",
    `Bagian B: ${selectedAdminSpec.label}`,
  ];

  return (
    <div ref={cardTopRef} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Card Form Pendaftaran */}
      <div className={`glassCard ${styles.dashCard}`}>
        <div className={styles.header}>
          <div className="badge">
            <i className="bx bx-user-plus" /> Khusus Anggota Cavallery
          </div>
          <h1 className={styles.title}>Daftar Admin &amp; Volunteer</h1>
          <p className={styles.subtitle}>
            Tertarik ikut bantu ngurus project dan kegiatan Cavallery untuk Erine? Daftar di sini ya.
          </p>
        </div>

        {/* Pilihan Role Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setRoleType("admin");
              setAdminStep(0);
              setAlert(null);
            }}
            style={{
              textAlign: "left",
              padding: "16px",
              borderRadius: 14,
              cursor: "pointer",
              border:
                roleType === "admin"
                  ? "2px solid var(--gold)"
                  : "1px solid var(--border)",
              background:
                roleType === "admin"
                  ? "rgba(229, 120, 48, 0.1)"
                  : "var(--surface)",
              color: "var(--fg)",
              transition: "all 0.2s",
              minHeight: 44,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 6,
              }}
            >
              <span
                style={{
                  fontWeight: 800,
                  fontSize: "1rem",
                  color: roleType === "admin" ? "var(--gold)" : "var(--fg)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <i className="bx bxs-shield-alt-2" /> Admin Fanbase
              </span>
              {roleType === "admin" && (
                <i
                  className="bx bxs-check-circle"
                  style={{ color: "var(--gold)", fontSize: "1.2rem" }}
                />
              )}
            </div>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--fg-muted)", lineHeight: 1.45 }}>
              Pengurus aktif Cavallery (Korlap, Social Media, Designer, Designer Esport, Admin Esport, Video Editor).
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setRoleType("volunteer");
              setAlert(null);
            }}
            style={{
              textAlign: "left",
              padding: "16px",
              borderRadius: 14,
              cursor: "pointer",
              border:
                roleType === "volunteer"
                  ? "2px solid var(--gold)"
                  : "1px solid var(--border)",
              background:
                roleType === "volunteer"
                  ? "rgba(229, 120, 48, 0.1)"
                  : "var(--surface)",
              color: "var(--fg)",
              transition: "all 0.2s",
              minHeight: 44,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 6,
              }}
            >
              <span
                style={{
                  fontWeight: 800,
                  fontSize: "1rem",
                  color: roleType === "volunteer" ? "var(--gold)" : "var(--fg)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <i className="bx bx-heart" /> Volunteer
              </span>
              {roleType === "volunteer" && (
                <i
                  className="bx bxs-check-circle"
                  style={{ color: "var(--gold)", fontSize: "1.2rem" }}
                />
              )}
            </div>
            <p style={{ margin: 0, fontSize: "0.78rem", color: "var(--fg-muted)", lineHeight: 1.45 }}>
              Bantu-bantu project tertentu seperti Seitansai, event teater, dekorasi, atau dokumentasi lapangan.
            </p>
          </button>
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

        {hasPendingForSelected ? (
          <div
            style={{
              padding: "18px 20px",
              borderRadius: 14,
              background: "rgba(245, 158, 11, 0.1)",
              border: "1px solid rgba(245, 158, 11, 0.35)",
              color: "var(--fg)",
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            <i
              className="bx bx-time-five"
              style={{ color: "#f59e0b", fontSize: "1.4rem", flexShrink: 0, marginTop: 2 }}
            />
            <div>
              <div style={{ fontWeight: 800, fontSize: "0.92rem", marginBottom: 4 }}>
                Pendaftaran {roleType === "admin" ? "Admin" : "Volunteer"} Sedang Diproses
              </div>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--fg-muted)", lineHeight: 1.5 }}>
                Pengajuan kamu untuk peran ini lagi dicek sama admin. Cek statusnya di bagian riwayat di bawah.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            {/* Info Otomatis Anggota */}
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                background: "var(--surface)",
                border: "1px solid var(--border)",
                fontSize: "0.8rem",
                color: "var(--fg-muted)",
                display: "flex",
                flexWrap: "wrap",
                gap: "8px 18px",
              }}
            >
              <span>
                Nama: <strong style={{ color: "var(--fg)" }}>{sessionUser?.nama || "-"}</strong>
              </span>
              <span>
                No. Anggota: <strong style={{ color: "var(--gold)" }}>{sessionUser?.noAnggota || "-"}</strong>
              </span>
              {sessionUser?.idLine && (
                <span>
                  ID LINE: <strong style={{ color: "var(--fg)" }}>{sessionUser.idLine}</strong>
                </span>
              )}
            </div>

            {roleType === "admin" ? (
              <>
                {/* Progress Bar Halaman Bertahap */}
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: 12,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontSize: "0.76rem", fontWeight: 800, color: "var(--gold)" }}>
                      Halaman {adminStep + 1} dari 3
                    </span>
                    <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--fg)" }}>
                      {ADMIN_STEP_TITLES[adminStep]}
                    </span>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: 6,
                      borderRadius: 999,
                      background: "rgba(128, 128, 128, 0.2)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round(((adminStep + 1) / 3) * 100)}%`,
                        height: "100%",
                        background: "var(--gold)",
                        transition: "width 0.25s ease",
                      }}
                    />
                  </div>
                </div>

                {/* HALAMAN 1: PILIH DIVISI */}
                {adminStep === 0 && (
                  <div className={styles.field}>
                    <div className={styles.labelRow}>
                      <label className={styles.label}>Pilih Divisi Admin Cavallery</label>
                      <span className={styles.badgeWajib}>WAJIB</span>
                    </div>
                    <select
                      className={styles.select}
                      value={adminDivisi}
                      onChange={(e) => setAdminDivisi(e.target.value)}
                    >
                      {OPREC_ADMIN_DIVISIONS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                    <span style={{ fontSize: "0.78rem", color: "var(--fg-muted)", marginTop: 6 }}>
                      {selectedAdminSpec.shortDesc}
                    </span>
                  </div>
                )}

                {/* HALAMAN 2: BAGIAN A — PERTANYAAN UMUM */}
                {adminStep === 1 && (
                  <div
                    style={{
                      padding: "14px 16px",
                      borderRadius: 14,
                      background: "rgba(229, 120, 48, 0.06)",
                      border: "1px solid rgba(229, 120, 48, 0.25)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 800,
                        fontSize: "0.92rem",
                        color: "var(--gold)",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <i className="bx bx-list-ul" /> A. Pertanyaan Umum (Untuk Semua Pendaftar)
                    </div>

                    {OPREC_GENERAL_QUESTIONS.map((q, idx) => (
                      <div key={q.field_key} className={styles.field} style={{ margin: 0 }}>
                        <div className={styles.labelRow}>
                          <label className={styles.label} style={{ lineHeight: 1.4 }}>
                            {idx + 1}. {q.label}
                          </label>
                          <span className={styles.badgeWajib}>WAJIB</span>
                        </div>
                        <textarea
                          className={styles.input}
                          rows={3}
                          style={{ minHeight: 82, resize: "vertical", paddingTop: 10 }}
                          placeholder={q.placeholder || "Tulis jawaban kamu di sini..."}
                          value={adminAnswers[q.field_key] || ""}
                          onChange={(e) => handleAdminAnswerChange(q.field_key, e.target.value)}
                          required
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* HALAMAN 3: BAGIAN B — PERTANYAAN KHUSUS DIVISI */}
                {adminStep === 2 && (
                  <>
                    <div
                      style={{
                        padding: "14px 16px",
                        borderRadius: 14,
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: "0.92rem",
                          color: "var(--primary)",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <i className="bx bx-briefcase-alt-2" style={{ color: "var(--gold)" }} /> B.
                        Pertanyaan Khusus — {selectedAdminSpec.label}
                      </div>

                      {selectedAdminSpec.questions.map((q, idx) => (
                        <div key={q.field_key} className={styles.field} style={{ margin: 0 }}>
                          <div className={styles.labelRow}>
                            <label className={styles.label} style={{ lineHeight: 1.4 }}>
                              {idx + 1}. {q.label}
                            </label>
                            <span className={styles.badgeWajib}>WAJIB</span>
                          </div>
                          {q.type === "text" ? (
                            <input
                              type="text"
                              className={styles.input}
                              placeholder={q.placeholder || "Tulis jawaban kamu di sini..."}
                              value={adminAnswers[q.field_key] || ""}
                              onChange={(e) => handleAdminAnswerChange(q.field_key, e.target.value)}
                              required
                            />
                          ) : (
                            <textarea
                              className={styles.input}
                              rows={3}
                              style={{ minHeight: 82, resize: "vertical", paddingTop: 10 }}
                              placeholder={q.placeholder || "Tulis jawaban kamu di sini..."}
                              value={adminAnswers[q.field_key] || ""}
                              onChange={(e) => handleAdminAnswerChange(q.field_key, e.target.value)}
                              required
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className={styles.field}>
                      <div className={styles.labelRow}>
                        <label className={styles.label}>
                          Link Portofolio / Hasil Karya
                        </label>
                        <span className={styles.badgeOpsional}>OPSIONAL</span>
                      </div>
                      <input
                        type="url"
                        className={styles.input}
                        placeholder="https://drive.google.com/... atau link sosmed"
                        value={portofolioUrl}
                        onChange={(e) => setPortofolioUrl(e.target.value)}
                      />
                    </div>
                  </>
                )}

                {/* Navigasi Halaman Bertahap */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    marginTop: 6,
                    flexWrap: "wrap",
                  }}
                >
                  {adminStep > 0 ? (
                    <button
                      type="button"
                      onClick={handleAdminPrev}
                      style={{
                        padding: "11px 18px",
                        borderRadius: 10,
                        border: "1px solid var(--border)",
                        background: "var(--surface)",
                        color: "var(--fg)",
                        fontWeight: 700,
                        fontSize: "0.88rem",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        minHeight: 44,
                      }}
                    >
                      <i className="bx bx-left-arrow-alt" /> Sebelumnya
                    </button>
                  ) : (
                    <div />
                  )}

                  {adminStep < 2 ? (
                    <button
                      type="button"
                      className={styles.submitBtn}
                      onClick={handleAdminNext}
                      style={{ width: "auto", minWidth: 180, margin: 0 }}
                    >
                      Halaman Berikutnya <i className="bx bx-right-arrow-alt" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className={styles.submitBtn}
                      disabled={submitting}
                      style={{ width: "auto", minWidth: 200, margin: 0 }}
                    >
                      {submitting ? (
                        <>
                          <i className="bx bx-loader-alt bx-spin" /> Mengirim...
                        </>
                      ) : (
                        <>
                          <i className="bx bx-paper-plane" /> Kirim Pendaftaran Admin
                        </>
                      )}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>Bidang Volunteer</label>
                    <span className={styles.badgeWajib}>WAJIB</span>
                  </div>
                  <select
                    className={styles.select}
                    value={volDivisi}
                    onChange={(e) => setVolDivisi(e.target.value)}
                  >
                    {VOLUNTEER_DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>Alasan Mendaftar Volunteer</label>
                    <span className={styles.badgeWajib}>WAJIB</span>
                  </div>
                  <textarea
                    className={styles.input}
                    rows={4}
                    style={{ minHeight: 100, resize: "vertical", paddingTop: 10 }}
                    placeholder="Tulis alasan kamu mau gabung jadi volunteer..."
                    value={alasan}
                    onChange={(e) => setAlasan(e.target.value)}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>Pengalaman Sebelumnya</label>
                    <span className={styles.badgeOpsional}>OPSIONAL</span>
                  </div>
                  <textarea
                    className={styles.input}
                    rows={3}
                    style={{ minHeight: 76, resize: "vertical", paddingTop: 10 }}
                    placeholder="Pernah ikut panitia event / project apa?"
                    value={pengalaman}
                    onChange={(e) => setPengalaman(e.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>Ketersediaan Waktu</label>
                    <span className={styles.badgeOpsional}>OPSIONAL</span>
                  </div>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="Misal: Sabtu-Minggu / pas ada show teater"
                    value={ketersediaan}
                    onChange={(e) => setKetersediaan(e.target.value)}
                  />
                </div>

                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>Link Portofolio / Sosmed</label>
                    <span className={styles.badgeOpsional}>OPSIONAL</span>
                  </div>
                  <input
                    type="url"
                    className={styles.input}
                    placeholder="https://drive.google.com/... atau link sosmed"
                    value={portofolioUrl}
                    onChange={(e) => setPortofolioUrl(e.target.value)}
                  />
                </div>

                <button type="submit" className={styles.submitBtn} disabled={submitting}>
                  {submitting ? (
                    <>
                      <i className="bx bx-loader-alt bx-spin" /> Mengirim...
                    </>
                  ) : (
                    <>
                      <i className="bx bx-paper-plane" /> Kirim Pendaftaran Volunteer
                    </>
                  )}
                </button>
              </>
            )}
          </form>
        )}
      </div>

      {/* Card Riwayat & Status Pendaftaran */}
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
            <i className="bx bx-list-check" style={{ color: "var(--gold)" }} />
            Status Pendaftaran Saya
          </h2>
          <button
            type="button"
            onClick={fetchApplications}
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
            <p style={{ margin: "6px 0 0", fontSize: "0.85rem" }}>Memuat status pendaftaran...</p>
          </div>
        ) : applications.length === 0 ? (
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
            Belum ada riwayat pendaftaran Admin atau Volunteer.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {applications.map((app) => {
              const meta = STATUS_META[app.status] || STATUS_META.diproses;
              return (
                <div
                  key={app.id}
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
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 999,
                          background: "rgba(229, 120, 48, 0.14)",
                          color: "var(--gold)",
                          fontWeight: 800,
                          fontSize: "0.75rem",
                          textTransform: "uppercase",
                        }}
                      >
                        {app.role_type === "admin" ? "Admin Fanbase" : "Volunteer"}
                      </span>
                      {app.divisi && (
                        <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--fg)" }}>
                          {app.divisi}
                        </span>
                      )}
                    </div>

                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "4px 12px",
                        borderRadius: 999,
                        background: meta.bg,
                        border: `1px solid ${meta.border}`,
                        color: meta.color,
                        fontSize: "0.78rem",
                        fontWeight: 800,
                      }}
                    >
                      <i className={`bx ${meta.icon}`} />
                      {meta.label}
                    </span>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: "0.83rem",
                      color: "var(--fg-muted)",
                      lineHeight: 1.5,
                    }}
                  >
                    {app.alasan}
                  </p>

                  {/* Feedback / Alasan Penolakan dari Admin */}
                  {app.feedback && (
                    <div
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        background:
                          app.status === "ditolak"
                            ? "rgba(239, 68, 68, 0.09)"
                            : "rgba(16, 185, 129, 0.09)",
                        border:
                          app.status === "ditolak"
                            ? "1px solid rgba(239, 68, 68, 0.3)"
                            : "1px solid rgba(16, 185, 129, 0.3)",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 800,
                          color: app.status === "ditolak" ? "#ef4444" : "#10b981",
                          marginBottom: 3,
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <i className="bx bx-message-square-detail" />
                        {app.status === "ditolak" ? "Alasan Penolakan:" : "Catatan Admin:"}
                      </div>
                      <div style={{ fontSize: "0.82rem", color: "var(--fg)", lineHeight: 1.45 }}>
                        {app.feedback}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                      fontSize: "0.72rem",
                      color: "var(--fg-muted)",
                      borderTop: "1px solid var(--border)",
                      paddingTop: 8,
                    }}
                  >
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      <span>
                        Diajukan:{" "}
                        {app.created_at
                          ? new Date(app.created_at).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "-"}
                      </span>
                      {app.reviewed_by && (
                        <span>
                          Ditinjau oleh: <strong>{app.reviewed_by}</strong>
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelApplication(app.id)}
                      style={{
                        background: "rgba(239, 68, 68, 0.1)",
                        border: "1px solid rgba(239, 68, 68, 0.3)",
                        color: "#ef4444",
                        padding: "4px 10px",
                        borderRadius: 6,
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Hapus
                    </button>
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
