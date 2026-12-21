"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  OPREC_PERSONAL_QUESTIONS,
  OPREC_GENERAL_QUESTIONS,
  OPREC_DIVISION_QUESTIONS,
  OPREC_ROLE_OPTIONS,
  OPREC_AGREEMENT_OPTIONS,
  FIELD_ROLE_NAMES,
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

const CARD_TO_ROLE_MAP: Record<string, string> = {
  "Lapangan & Event": "Koordinator Lapangan",
  "Koordinator Lapangan (Korlap)": "Koordinator Lapangan",
  Humas: "Humas",
  "Humas & Moderator": "Humas",
  "Desain & Ilustrasi": "Desainer Grafis",
  Designer: "Desainer Grafis",
  "Designer Esport": "Desainer Grafis",
  "Media & Konten": "Content Planner",
  "Social Media (Content Planner)": "Content Planner",
  Esports: "Admin Esports",
  "Admin Esport": "Admin Esports",
  "Video Editor": "Video Editor",
  "Web & IT": "Web Developer",
  "Usulan sendiri": "Usulan sendiri",
  "Usulan Sendiri": "Usulan sendiri",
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
  const draftStorageKey = `cava_kas_oprec26_draft_${sessionUser?.id || "anon"}`;
  const [applications, setApplications] = useState<RoleApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const cardTopRef = useRef<HTMLDivElement>(null);
  const fieldRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Form state
  const [roleType, setRoleType] = useState<"admin" | "volunteer">("admin");
  const [adminStep, setAdminStep] = useState<number>(0); // 0: Data Diri, 1: Umum, 2: Divisi, 3: Tinjau & Kirim
  const [confirmReady, setConfirmReady] = useState(false);
  const [adminAnswers, setAdminAnswers] = useState<Record<string, any>>({});
  const [disabledRoles, setDisabledRoles] = useState<string[]>([]);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Volunteer form state
  const [volDivisi, setVolDivisi] = useState(VOLUNTEER_DIVISIONS[0]);
  const [alasan, setAlasan] = useState("");
  const [pengalaman, setPengalaman] = useState("");
  const [ketersediaan, setKetersediaan] = useState("");
  const [portofolioUrl, setPortofolioUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  // Load draft & prefill member info
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      const mappedInitial =
        CARD_TO_ROLE_MAP[initialDivision] ||
        (OPREC_ROLE_OPTIONS.includes(initialDivision) ? initialDivision : "");
      setAdminAnswers({
        ...(sessionUser?.nama ? { oprec26_nama_lengkap: sessionUser.nama } : {}),
        ...(sessionUser?.idLine ? { oprec26_id_line: sessionUser.idLine } : {}),
        ...parsed,
        ...(mappedInitial ? { oprec26_divisi: mappedInitial } : {}),
      });
    } catch {
      const mappedInitial =
        CARD_TO_ROLE_MAP[initialDivision] ||
        (OPREC_ROLE_OPTIONS.includes(initialDivision) ? initialDivision : "");
      setAdminAnswers({
        ...(sessionUser?.nama ? { oprec26_nama_lengkap: sessionUser.nama } : {}),
        ...(sessionUser?.idLine ? { oprec26_id_line: sessionUser.idLine } : {}),
        ...(mappedInitial ? { oprec26_divisi: mappedInitial } : {}),
      });
    } finally {
      setDraftLoaded(true);
    }
  }, [draftStorageKey, initialDivision, sessionUser?.nama, sessionUser?.idLine]);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(adminAnswers));
    } catch {}
  }, [adminAnswers, draftLoaded, draftStorageKey]);

  useEffect(() => {
    const mapped =
      CARD_TO_ROLE_MAP[initialDivision] ||
      (OPREC_ROLE_OPTIONS.includes(initialDivision) ? initialDivision : "");
    if (mapped) {
      setRoleType("admin");
      setAdminAnswers((prev) => ({ ...prev, oprec26_divisi: mapped }));
    }
  }, [initialDivision]);

  const selectedDivision: string = String(adminAnswers["oprec26_divisi"] || "");
  const backupDivision: string = String(adminAnswers["oprec26_divisi_cadangan"] || "");
  const isDesgrafSelected =
    selectedDivision === "Desainer Grafis" || backupDivision === "Desainer Grafis";
  const isUsulanSelected =
    selectedDivision === "Usulan sendiri" || backupDivision === "Usulan sendiri";
  const isFieldRoleSelected =
    FIELD_ROLE_NAMES.has(selectedDivision) || FIELD_ROLE_NAMES.has(backupDivision);

  const isQuestionVisible = (q: OprecQuestionItem): boolean => {
    switch (q.field_key) {
      case "oprec26_penempatan_desgraf":
        return isDesgrafSelected;
      case "oprec26_usulan_peran":
      case "oprec26_usulan_manfaat":
        return isUsulanSelected;
      case "oprec26_domisili_jabodetabek":
      case "oprec26_kesiapan_offline":
        return isFieldRoleSelected;
      default:
        return true;
    }
  };

  const isQuestionRequired = (q: OprecQuestionItem): boolean => {
    switch (q.field_key) {
      case "oprec26_penempatan_desgraf":
        return isDesgrafSelected;
      case "oprec26_usulan_peran":
      case "oprec26_usulan_manfaat":
        return isUsulanSelected;
      case "oprec26_domisili_jabodetabek":
      case "oprec26_kesiapan_offline":
        return isFieldRoleSelected;
      default:
        return Boolean(q.is_required);
    }
  };

  const adminStepGroups: { title: string; subtitle: string; questions: OprecQuestionItem[] }[] = [
    {
      title: "Data Diri",
      subtitle: "Lengkapi data dirimu terlebih dahulu. Nomor WhatsApp hanya diminta jika diterima.",
      questions: OPREC_PERSONAL_QUESTIONS,
    },
    {
      title: "Bagian A: Pertanyaan Umum",
      subtitle: "Jawab 6 pertanyaan umum di bawah ini dengan jujur dan jelas.",
      questions: OPREC_GENERAL_QUESTIONS,
    },
    {
      title: "Bagian B: Divisi",
      subtitle: "Pilih divisi utama, divisi cadangan (opsional), dan lengkapi persetujuan.",
      questions: OPREC_DIVISION_QUESTIONS.filter(isQuestionVisible),
    },
  ];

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
    fetch("/api/recruitment/master-data?t=" + Date.now())
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data?.disabledRoles)) {
          setDisabledRoles(json.data.disabledRoles);
        }
      })
      .catch(() => {});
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

  const handleAdminAnswerChange = (fieldKey: string, val: any) => {
    setAdminAnswers((prev) => ({ ...prev, [fieldKey]: val }));
    if (fieldErrors[fieldKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    }
    if (alert?.type === "error") setAlert(null);
  };

  const handleCheckboxToggle = (key: string, option: string, isSingle: boolean) => {
    if (isSingle) {
      handleAdminAnswerChange(key, !adminAnswers[key]);
    } else {
      const currentList: string[] = Array.isArray(adminAnswers[key]) ? adminAnswers[key] : [];
      const nextList = currentList.includes(option)
        ? currentList.filter((item) => item !== option)
        : [...currentList, option];
      handleAdminAnswerChange(key, nextList);
    }
  };

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {}
    setAdminAnswers({
      ...(sessionUser?.nama ? { oprec26_nama_lengkap: sessionUser.nama } : {}),
      ...(sessionUser?.idLine ? { oprec26_id_line: sessionUser.idLine } : {}),
    });
    setFieldErrors({});
    setAdminStep(0);
    setAlert(null);
  };

  const scrollCardTop = () => {
    cardTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const focusField = (fieldKey: string) => {
    const el = fieldRefs.current[fieldKey];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = el.querySelector<HTMLElement>("input, textarea, select, button");
      if (focusable) {
        setTimeout(() => focusable.focus({ preventScroll: true }), 180);
      }
    }
  };

  const validateQuestionList = (list: OprecQuestionItem[]): boolean => {
    const errors: Record<string, string> = {};
    let firstKey = "";
    let firstMsg = "";

    const setErr = (key: string, msg: string) => {
      if (!errors[key]) {
        errors[key] = msg;
        if (!firstKey) {
          firstKey = key;
          firstMsg = msg;
        }
      }
    };

    for (const q of list) {
      const val = adminAnswers[q.field_key];
      const mustFill = isQuestionRequired(q);

      if (mustFill) {
        const isEmpty =
          val === undefined ||
          val === null ||
          (typeof val === "string" && val.trim() === "") ||
          (Array.isArray(val) && val.length === 0) ||
          (q.type === "checkbox" && (val === false || val === 0 || val === "false"));

        if (isEmpty) {
          if (q.field_key === "oprec26_wa_bersedia") {
            setErr(q.field_key, "Centang untuk lanjut.");
          } else if (q.field_key === "oprec26_persetujuan") {
            setErr(q.field_key, "Centang semua untuk lanjut.");
          } else {
            setErr(q.field_key, "Wajib diisi.");
          }
          continue;
        }
      }

      if (q.field_key === "oprec26_persetujuan") {
        const arr = Array.isArray(val) ? val : [];
        if (arr.length < OPREC_AGREEMENT_OPTIONS.length) {
          setErr(q.field_key, "Centang semua untuk lanjut.");
          continue;
        }
      }

      if (q.field_key === "oprec26_divisi_cadangan" && val && val === selectedDivision) {
        setErr(q.field_key, "Pilih yang beda dari divisi utama.");
        continue;
      }

      if (q.field_key === "oprec26_domisili_jabodetabek" && isFieldRoleSelected && val === "Tidak") {
        setErr(
          q.field_key,
          "Maaf, peran lapangan hanya untuk domisili Jabodetabek. Ganti divisi utama atau cadangan yang termasuk peran lapangan."
        );
        continue;
      }

      if (val !== undefined && val !== null && String(val).trim() !== "") {
        const strVal = String(val).trim();
        if (q.type === "number") {
          const num = Number(strVal);
          if (q.field_key === "oprec26_usia" && (isNaN(num) || num < 10 || num > 80)) {
            setErr(q.field_key, "Isi usia dengan angka yang wajar.");
          }
        }
        if (q.type === "url" && !/^https?:\/\//i.test(strVal)) {
          setErr(q.field_key, "Link harus diawali http:// atau https://");
        }
        if ((q.type === "text" || q.type === "textarea") && q.validation?.min !== undefined) {
          if (strVal.length < q.validation.min) {
            setErr(q.field_key, `Minimal ${q.validation.min} karakter, baru ${strVal.length}.`);
          }
        }
      }
    }

    setFieldErrors(errors);
    if (firstKey) {
      setAlert({ type: "error", msg: firstMsg });
      focusField(firstKey);
      return false;
    }
    return true;
  };

  const handleAdminNext = () => {
    setAlert(null);
    if (adminStep < 3 && !validateQuestionList(adminStepGroups[adminStep].questions)) return;
    setAdminStep((s) => Math.min(3, s + 1));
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
      if (adminStep < 3) {
        handleAdminNext();
        return;
      }

      for (let i = 0; i < adminStepGroups.length; i++) {
        if (!validateQuestionList(adminStepGroups[i].questions)) {
          setAdminStep(i);
          return;
        }
      }

      if (!confirmReady) {
        setAlert({
          type: "error",
          msg: "Centang konfirmasi bahwa kamu sudah yakin dengan data yang diisi sebelum mengirim.",
        });
        return;
      }

      const formatAns = (val: any) =>
        typeof val === "boolean"
          ? val
            ? "Ya, bersedia"
            : "Tidak"
          : Array.isArray(val)
          ? val.join(", ")
          : String(val || "").trim();

      const structuredAnswers = {
        divisi: selectedDivision,
        divisi_cadangan: backupDivision || null,
        data_diri: OPREC_PERSONAL_QUESTIONS.map((q) => ({
          field_key: q.field_key,
          question: q.label,
          answer: formatAns(adminAnswers[q.field_key]),
        })),
        umum: OPREC_GENERAL_QUESTIONS.map((q) => ({
          field_key: q.field_key,
          question: q.label,
          answer: formatAns(adminAnswers[q.field_key]),
        })),
        divisi_detail: OPREC_DIVISION_QUESTIONS.filter(isQuestionVisible).map((q) => ({
          field_key: q.field_key,
          question: q.label,
          answer: formatAns(adminAnswers[q.field_key]),
        })),
      };

      const mainMotivation =
        String(adminAnswers["oprec26_umum_motivasi"] || "").trim() ||
        `Pendaftaran Admin Divisi ${selectedDivision}`;

      setSubmitting(true);
      try {
        const res = await fetch("/api/role-applications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role_type: "admin",
            divisi: selectedDivision,
            alasan: mainMotivation,
            pengalaman: String(adminAnswers["oprec26_umum_pengalaman"] || "").trim(),
            ketersediaan: `${formatAns(adminAnswers["oprec26_umum_jam_aktif"])} (${formatAns(
              adminAnswers["oprec26_umum_waktu_minggu"]
            )})`,
            portofolio_url: String(adminAnswers["oprec26_portofolio"] || "").trim(),
            answers_json: structuredAnswers,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.status) {
          setAlert({ type: "error", msg: json.message || "Gagal mengirim pendaftaran." });
        } else {
          setAlert({
            type: "success",
            msg:
              json.message ||
              `Makasih, ${adminAnswers["oprec26_nama_panggilan"] || "Kak"}! Pendaftaran untuk ${selectedDivision} berhasil dikirim.`,
          });
          try {
            localStorage.removeItem(draftStorageKey);
          } catch {}
          setAdminAnswers({
            ...(sessionUser?.nama ? { oprec26_nama_lengkap: sessionUser.nama } : {}),
            ...(sessionUser?.idLine ? { oprec26_id_line: sessionUser.idLine } : {}),
          });
          setConfirmReady(false);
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

  const currentStepTitle =
    adminStep < 3 ? adminStepGroups[adminStep].title : "Tinjau & Kirim";
  const currentStepSubtitle =
    adminStep < 3
      ? adminStepGroups[adminStep].subtitle
      : "Periksa kembali seluruh isianmu sebelum mengirim pendaftaran.";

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
            Formulir pendaftaran Admin di sini sama dengan halaman resmi Oprec Admin Cavallery.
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
              Lapangan &amp; event, humas, desain &amp; ilustrasi, media &amp; konten, esports, web &amp; IT, atau usulanmu sendiri.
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
                {/* Progress Bar 4 Langkah + Hapus Draf */}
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
                      Langkah {adminStep + 1} dari 4 — {currentStepTitle}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearDraft}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--fg-muted)",
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        textDecoration: "underline",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <i className="bx bx-trash" /> Hapus draf
                    </button>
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
                        width: `${Math.round(((adminStep + 1) / 4) * 100)}%`,
                        height: "100%",
                        background: "var(--gold)",
                        transition: "width 0.25s ease",
                      }}
                    />
                  </div>
                  <p style={{ margin: "8px 0 0", fontSize: "0.78rem", color: "var(--fg-muted)" }}>
                    {currentStepSubtitle}
                  </p>
                </div>

                {/* LANGKAH 1-3: FORM PERTANYAAN */}
                {adminStep < 3 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {adminStepGroups[adminStep].questions.map((q) => {
                      const val = adminAnswers[q.field_key] ?? "";
                      const required = isQuestionRequired(q);
                      const fErr = fieldErrors[q.field_key];
                      const charLen = typeof val === "string" ? val.trim().length : 0;
                      const minChars = q.validation?.min;

                      return (
                        <div
                          key={q.field_key}
                          ref={(el) => {
                            fieldRefs.current[q.field_key] = el;
                          }}
                          className={styles.field}
                          style={{ margin: 0 }}
                        >
                          <div className={styles.labelRow}>
                            <label className={styles.label} style={{ lineHeight: 1.4 }}>
                              {q.label}
                            </label>
                            {required ? (
                              <span className={styles.badgeWajib}>WAJIB</span>
                            ) : (
                              <span className={styles.badgeOpsional}>OPSIONAL</span>
                            )}
                          </div>
                          {q.help_text && (
                            <span style={{ fontSize: "0.75rem", color: "var(--fg-muted)", marginBottom: 4 }}>
                              {q.help_text}
                            </span>
                          )}

                          {q.type === "textarea" ? (
                            <>
                              <textarea
                                className={styles.input}
                                rows={3}
                                style={{
                                  minHeight: 88,
                                  resize: "vertical",
                                  paddingTop: 10,
                                  ...(fErr ? { borderColor: "#ef4444" } : {}),
                                }}
                                placeholder={q.placeholder || ""}
                                value={val}
                                onChange={(e) => handleAdminAnswerChange(q.field_key, e.target.value)}
                                required={required}
                              />
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "flex-end",
                                  fontSize: "0.72rem",
                                  marginTop: 4,
                                  color:
                                    minChars && charLen < minChars
                                      ? "#f59e0b"
                                      : minChars && charLen >= minChars
                                      ? "#10b981"
                                      : "var(--fg-muted)",
                                }}
                              >
                                {minChars ? `${charLen}/${minChars} karakter` : `${charLen} karakter`}
                              </div>
                            </>
                          ) : q.type === "select" ? (
                            <select
                              className={styles.select}
                              value={val}
                              onChange={(e) => handleAdminAnswerChange(q.field_key, e.target.value)}
                              required={required}
                              style={fErr ? { borderColor: "#ef4444" } : undefined}
                            >
                              <option value="">
                                {q.field_key === "oprec26_divisi_cadangan"
                                  ? "-- Tidak ada / Opsional --"
                                  : `-- Pilih ${q.label} --`}
                              </option>
                              {q.options
                                ?.filter((opt) => {
                                  if (
                                    q.field_key === "oprec26_divisi" ||
                                    q.field_key === "oprec26_divisi_cadangan"
                                  ) {
                                    return !disabledRoles.includes(opt);
                                  }
                                  return true;
                                })
                                .map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                            </select>
                          ) : q.type === "radio" ? (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                              {q.options?.map((opt) => {
                                const isSelected = val === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => handleAdminAnswerChange(q.field_key, opt)}
                                    style={{
                                      padding: "9px 14px",
                                      borderRadius: 10,
                                      border: isSelected
                                        ? "2px solid var(--gold)"
                                        : "1px solid var(--border)",
                                      background: isSelected
                                        ? "rgba(229, 120, 48, 0.14)"
                                        : "var(--surface)",
                                      color: isSelected ? "var(--gold)" : "var(--fg)",
                                      fontWeight: isSelected ? 700 : 500,
                                      fontSize: "0.85rem",
                                      cursor: "pointer",
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 6,
                                    }}
                                  >
                                    <i
                                      className={
                                        isSelected ? "bx bx-radio-circle-marked" : "bx bx-radio-circle"
                                      }
                                    />
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : q.type === "checkbox" ? (
                            !q.options || q.options.length <= 1 ? (
                              <label
                                style={{
                                  display: "flex",
                                  alignItems: "flex-start",
                                  gap: 10,
                                  padding: "11px 13px",
                                  borderRadius: 10,
                                  background: Boolean(val)
                                    ? "rgba(229, 120, 48, 0.12)"
                                    : "var(--surface)",
                                  border: fErr
                                    ? "1.5px solid #ef4444"
                                    : Boolean(val)
                                    ? "1.5px solid var(--gold)"
                                    : "1px solid var(--border)",
                                  cursor: "pointer",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(val)}
                                  onChange={() => handleCheckboxToggle(q.field_key, "", true)}
                                  style={{ width: 18, height: 18, accentColor: "var(--gold)", marginTop: 2, flexShrink: 0 }}
                                />
                                <span style={{ fontSize: "0.85rem", color: "var(--fg)", lineHeight: 1.45 }}>
                                  {q.options?.[0] || q.label}
                                </span>
                              </label>
                            ) : (
                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns:
                                    q.field_key === "oprec26_persetujuan"
                                      ? "1fr"
                                      : "repeat(auto-fill, minmax(150px, 1fr))",
                                  gap: 8,
                                }}
                              >
                                {q.options.map((opt) => {
                                  const arr = Array.isArray(val) ? val : [];
                                  const checked = arr.includes(opt);
                                  return (
                                    <label
                                      key={opt}
                                      style={{
                                        display: "flex",
                                        alignItems: "flex-start",
                                        gap: 9,
                                        padding: "10px 12px",
                                        borderRadius: 10,
                                        background: checked
                                          ? "rgba(229, 120, 48, 0.12)"
                                          : "var(--surface)",
                                        border: fErr && !checked
                                          ? "1.5px solid #ef4444"
                                          : checked
                                          ? "1.5px solid var(--gold)"
                                          : "1px solid var(--border)",
                                        cursor: "pointer",
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => handleCheckboxToggle(q.field_key, opt, false)}
                                        style={{ width: 17, height: 17, accentColor: "var(--gold)", marginTop: 2, flexShrink: 0 }}
                                      />
                                      <span style={{ fontSize: "0.83rem", color: "var(--fg)", lineHeight: 1.4 }}>
                                        {opt}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            )
                          ) : (
                            <input
                              type={q.type}
                              className={styles.input}
                              placeholder={q.placeholder || ""}
                              value={val}
                              onChange={(e) => handleAdminAnswerChange(q.field_key, e.target.value)}
                              required={required}
                              style={fErr ? { borderColor: "#ef4444" } : undefined}
                            />
                          )}

                          {fErr && (
                            <div
                              style={{
                                marginTop: 4,
                                fontSize: "0.76rem",
                                color: "#f87171",
                                fontWeight: 600,
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <i className="bx bx-error-circle" />
                              <span>{fErr}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* LANGKAH 4: TINJAU & KIRIM */
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {adminStepGroups.map((grp, sIdx) => (
                      <div
                        key={grp.title}
                        style={{
                          padding: "13px 15px",
                          borderRadius: 12,
                          background: "var(--surface)",
                          border: "1px solid var(--border)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 9,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            borderBottom: "1px solid var(--border)",
                            paddingBottom: 7,
                          }}
                        >
                          <strong style={{ color: "var(--gold)", fontSize: "0.86rem" }}>
                            {grp.title}
                          </strong>
                          <button
                            type="button"
                            onClick={() => {
                              setAdminStep(sIdx);
                              scrollCardTop();
                            }}
                            style={{
                              padding: "4px 11px",
                              borderRadius: 7,
                              border: "1px solid rgba(229, 120, 48, 0.45)",
                              background: "rgba(229, 120, 48, 0.1)",
                              color: "var(--gold)",
                              fontSize: "0.74rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Ubah
                          </button>
                        </div>

                        {grp.questions.map((q) => {
                          const v = adminAnswers[q.field_key];
                          const display =
                            v === undefined || v === null || v === ""
                              ? "-"
                              : typeof v === "boolean"
                              ? v
                                ? "Ya, bersedia"
                                : "Belum dicentang"
                              : Array.isArray(v)
                              ? v.join(", ")
                              : String(v);
                          return (
                            <div
                              key={q.field_key}
                              style={{ borderBottom: "1px solid rgba(128,128,128,0.12)", paddingBottom: 6 }}
                            >
                              <div style={{ fontSize: "0.73rem", color: "var(--fg-muted)", fontWeight: 700 }}>
                                {q.label}
                              </div>
                              <div style={{ fontSize: "0.84rem", color: "var(--fg)", marginTop: 2, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                {display}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ))}

                    {/* Konfirmasi Akhir Sebelum Kirim */}
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 10,
                        padding: "13px 15px",
                        borderRadius: 12,
                        background: confirmReady ? "rgba(16, 185, 129, 0.12)" : "var(--surface)",
                        border: confirmReady ? "1.5px solid #10b981" : "1.5px solid var(--border)",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={confirmReady}
                        onChange={(e) => {
                          setConfirmReady(e.target.checked);
                          if (e.target.checked && alert?.type === "error") setAlert(null);
                        }}
                        style={{
                          width: 18,
                          height: 18,
                          accentColor: "#10b981",
                          marginTop: 2,
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ fontSize: "0.85rem", color: "var(--fg)", lineHeight: 1.45, fontWeight: 600 }}>
                        Saya sudah meninjau semua data di atas dan yakin isiannya sudah benar untuk dikirim.{" "}
                        <span style={{ color: "#ef4444" }}>*</span>
                      </span>
                    </label>
                  </div>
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

                  {adminStep < 3 ? (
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
                      disabled={submitting || !confirmReady}
                      style={{
                        width: "auto",
                        minWidth: 200,
                        margin: 0,
                        opacity: !confirmReady && !submitting ? 0.55 : 1,
                        cursor: !confirmReady && !submitting ? "not-allowed" : "pointer",
                      }}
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
