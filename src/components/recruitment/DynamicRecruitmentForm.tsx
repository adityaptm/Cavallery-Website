"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import type { Recruitment, RecruitmentQuestion } from "@/lib/dynamicRecruitment";
import { FIELD_ROLE_NAMES, OPREC_AGREEMENT_OPTIONS } from "@/lib/oprecAdminQuestions";
import styles from "@/app/join/page.module.css";

interface DynamicRecruitmentFormProps {
  recruitment: Recruitment;
  questions: RecruitmentQuestion[];
  initialDivision?: string;
  disabledRoles?: string[];
  onSuccess?: (submissionId: number) => void;
  onCancel?: () => void;
}

const CARD_TO_FORM_DIVISION_MAP: Record<string, string> = {
  "Lapangan & Event": "Koordinator Lapangan",
  Humas: "Humas",
  "Desain & Ilustrasi": "Desainer Grafis",
  "Media & Konten": "Content Planner",
  Esports: "Admin Esports",
  "Web & IT": "Web Developer",
  "Usulan sendiri": "Usulan sendiri",
  "Usulan Sendiri": "Usulan sendiri",
};

interface FormStep {
  id: string;
  title: string;
  subtitle: string;
  questions: RecruitmentQuestion[];
  isReview?: boolean;
}

export default function DynamicRecruitmentForm({
  recruitment,
  questions,
  initialDivision = "",
  disabledRoles = [],
  onSuccess,
  onCancel,
}: DynamicRecruitmentFormProps) {
  const draftStorageKey = `cava_join_draft_${recruitment.id}`;
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState<number | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState<string>("");
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [confirmReady, setConfirmReady] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const formTopRef = useRef<HTMLFormElement>(null);
  const fieldRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Honeypot field for anti-bot
  const [honeypot, setHoneypot] = useState("");

  const hasOprec26 = useMemo(
    () => questions.some((q) => q.field_key === "oprec26_nama_panggilan"),
    [questions]
  );

  // Load saved draft from localStorage and apply initialDivision if provided
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      const mappedInitial =
        CARD_TO_FORM_DIVISION_MAP[initialDivision] || initialDivision || "";
      setFormData({
        ...parsed,
        ...(mappedInitial ? { oprec26_divisi: mappedInitial } : {}),
      });
    } catch {
      const mappedInitial =
        CARD_TO_FORM_DIVISION_MAP[initialDivision] || initialDivision || "";
      if (mappedInitial) {
        setFormData({ oprec26_divisi: mappedInitial });
      }
    } finally {
      setDraftLoaded(true);
    }
  }, [draftStorageKey, initialDivision]);

  // Auto-save draft whenever formData changes
  useEffect(() => {
    if (!draftLoaded || submitted) return;
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(formData));
    } catch {}
  }, [formData, draftLoaded, submitted, draftStorageKey]);

  const sortedQuestions = useMemo(
    () => [...questions].sort((a, b) => a.sort_order - b.sort_order),
    [questions]
  );

  const selectedDivision: string =
    formData["oprec26_divisi"] || formData["division"] || "";
  const backupDivision: string = formData["oprec26_divisi_cadangan"] || "";

  const isDesgrafSelected =
    selectedDivision === "Desainer Grafis" || backupDivision === "Desainer Grafis";
  const isUsulanSelected =
    selectedDivision === "Usulan sendiri" || backupDivision === "Usulan sendiri";
  const isFieldRoleSelected =
    FIELD_ROLE_NAMES.has(selectedDivision) || FIELD_ROLE_NAMES.has(backupDivision);

  const isQuestionVisible = (q: RecruitmentQuestion): boolean => {
    if (!hasOprec26) return true;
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

  const isQuestionRequired = (q: RecruitmentQuestion): boolean => {
    if (!hasOprec26) return Boolean(q.is_required);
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

  const visibleQuestions = useMemo(
    () => sortedQuestions.filter((q) => isQuestionVisible(q)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sortedQuestions, hasOprec26, isDesgrafSelected, isUsulanSelected, isFieldRoleSelected]
  );

  // Build multi-step pages + Review Step
  const steps: FormStep[] = useMemo(() => {
    const built: FormStep[] = [];

    if (hasOprec26) {
      const personalKeys = new Set([
        "oprec26_nama_lengkap",
        "oprec26_nama_panggilan",
        "oprec26_usia",
        "oprec26_kota_domisili",
        "oprec26_id_line",
        "oprec26_wa_bersedia",
        "oprec26_discord",
        "oprec26_sosmed_ngidol",
      ]);

      const personalQuestions = visibleQuestions.filter((q) => personalKeys.has(q.field_key));
      const generalQuestions = visibleQuestions.filter((q) =>
        q.field_key.startsWith("oprec26_umum_")
      );
      const divisionQuestions = visibleQuestions.filter(
        (q) => !personalKeys.has(q.field_key) && !q.field_key.startsWith("oprec26_umum_")
      );

      if (personalQuestions.length > 0) {
        built.push({
          id: "personal",
          title: "Data Diri",
          subtitle: "Lengkapi data dirimu terlebih dahulu. Nomor WhatsApp hanya diminta jika diterima.",
          questions: personalQuestions,
        });
      }
      if (generalQuestions.length > 0) {
        built.push({
          id: "general",
          title: "Bagian A: Pertanyaan Umum",
          subtitle: "Jawab 6 pertanyaan umum di bawah ini dengan jujur dan jelas.",
          questions: generalQuestions,
        });
      }
      if (divisionQuestions.length > 0) {
        built.push({
          id: "division",
          title: "Bagian B: Divisi",
          subtitle: "Pilih divisi utama, divisi cadangan (opsional), dan lengkapi persetujuan.",
          questions: divisionQuestions,
        });
      }
    } else {
      const PAGE_SIZE = 5;
      const nonKas = visibleQuestions.filter((q) => q.field_key !== "kas_agreement");
      for (let i = 0; i < nonKas.length; i += PAGE_SIZE) {
        const pageNum = Math.floor(i / PAGE_SIZE) + 1;
        built.push({
          id: `page-${pageNum}`,
          title: `Halaman ${pageNum}`,
          subtitle: "Lengkapi pertanyaan pada halaman ini sebelum melanjutkan.",
          questions: nonKas.slice(i, i + PAGE_SIZE),
        });
      }
    }

    built.push({
      id: "review",
      title: "Tinjau & Kirim",
      subtitle: "Periksa kembali seluruh isianmu sebelum mengirim formulir.",
      questions: [],
      isReview: true,
    });

    return built;
  }, [hasOprec26, visibleQuestions]);

  const safeStepIndex = Math.min(currentStep, Math.max(0, steps.length - 1));
  const activeStep = steps[safeStepIndex];
  const isFirstStep = safeStepIndex === 0;
  const isLastStep = safeStepIndex === steps.length - 1;

  const handleFieldChange = (key: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (errorMsg) setErrorMsg("");
  };

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {}
    setFormData({});
    setFieldErrors({});
    setCurrentStep(0);
    setErrorMsg("");
  };

  const handleCheckboxToggle = (key: string, option: string, isSingleAgreement: boolean) => {
    if (isSingleAgreement) {
      setFormData((prev) => ({
        ...prev,
        [key]: !prev[key],
      }));
    } else {
      setFormData((prev) => {
        const currentList: string[] = Array.isArray(prev[key]) ? prev[key] : [];
        if (currentList.includes(option)) {
          return { ...prev, [key]: currentList.filter((item) => item !== option) };
        }
        return { ...prev, [key]: [...currentList, option] };
      });
    }
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (errorMsg) setErrorMsg("");
  };

  const focusAndScrollField = (fieldKey: string) => {
    const el = fieldRefs.current[fieldKey];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const focusable = el.querySelector<HTMLElement>("input, textarea, select, button");
      if (focusable) {
        setTimeout(() => focusable.focus({ preventScroll: true }), 180);
      }
    }
  };

  const validateQuestions = (list: RecruitmentQuestion[]): boolean => {
    const errors: Record<string, string> = {};
    let firstErrorKey = "";
    let firstErrorText = "";

    const setErr = (key: string, msg: string) => {
      if (!errors[key]) {
        errors[key] = msg;
        if (!firstErrorKey) {
          firstErrorKey = key;
          firstErrorText = msg;
        }
      }
    };

    for (const q of list) {
      const val = formData[q.field_key];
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
        const expectedCount = q.options?.length || OPREC_AGREEMENT_OPTIONS.length;
        if (arr.length < expectedCount) {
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
          if (q.field_key === "oprec26_usia") {
            if (isNaN(num) || num < 10 || num > 80) {
              setErr(q.field_key, "Isi usia dengan angka yang wajar.");
            }
          } else if (isNaN(num)) {
            setErr(q.field_key, "Harus berupa angka.");
          } else if (q.validation?.min !== undefined && num < q.validation.min) {
            setErr(q.field_key, `Minimal ${q.validation.min}.`);
          } else if (q.validation?.max !== undefined && num > q.validation.max) {
            setErr(q.field_key, `Maksimal ${q.validation.max}.`);
          }
        }

        if (q.type === "url" && !/^https?:\/\//i.test(strVal)) {
          setErr(q.field_key, "Link harus diawali http:// atau https://");
        }

        if (q.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) {
          setErr(q.field_key, "Format email tidak valid.");
        }

        if ((q.type === "text" || q.type === "textarea") && q.validation?.min !== undefined) {
          if (strVal.length < q.validation.min) {
            setErr(q.field_key, `Minimal ${q.validation.min} karakter, baru ${strVal.length}.`);
          }
        }
      }
    }

    setFieldErrors(errors);
    if (firstErrorKey) {
      setErrorMsg(firstErrorText);
      focusAndScrollField(firstErrorKey);
      return false;
    }
    return true;
  };

  const scrollFormTop = () => {
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleNextStep = () => {
    if (!validateQuestions(activeStep.questions)) return;
    setErrorMsg("");
    setFieldErrors({});
    setCurrentStep((s) => Math.min(steps.length - 1, s + 1));
    scrollFormTop();
  };

  const handlePrevStep = () => {
    setErrorMsg("");
    setCurrentStep((s) => Math.max(0, s - 1));
    scrollFormTop();
  };

  const handleJumpToStep = (stepIndex: number) => {
    setErrorMsg("");
    setCurrentStep(stepIndex);
    scrollFormTop();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!isLastStep) {
      handleNextStep();
      return;
    }

    if (!validateQuestions(visibleQuestions)) return;

    if (!confirmReady) {
      setErrorMsg("Centang konfirmasi bahwa kamu sudah yakin dengan data yang diisi sebelum mengirim.");
      return;
    }

    if (!hasOprec26 && recruitment.role_id === "admin" && !formData["kas_agreement"]) {
      setErrorMsg('Anda wajib menyetujui pernyataan: "Saya bersedia membayar uang kas sesuai ketentuan."');
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    const visibleKeys = new Set(visibleQuestions.map((q) => q.field_key));
    const filteredAnswers: Record<string, any> = {};
    if (!hasOprec26) {
      filteredAnswers.kas_agreement = Boolean(formData["kas_agreement"]);
    }
    for (const [k, v] of Object.entries(formData)) {
      if (visibleKeys.has(k)) {
        filteredAnswers[k] = v;
      }
    }

    try {
      const res = await fetch("/api/recruitment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recruitment_id: recruitment.id,
          answers: filteredAnswers,
          _hp_cav: honeypot,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal mengirimkan formulir. Isianmu tetap tersimpan.");
      }

      const regNo =
        json.registration_number ||
        (json.submission_id ? `CAV-${new Date().getFullYear()}-${String(json.submission_id).padStart(5, "0")}` : "");

      setSubmitted(true);
      setSubmissionId(json.submission_id || null);
      setRegistrationNumber(regNo);
      try {
        localStorage.removeItem(draftStorageKey);
      } catch {}
      if (onSuccess) onSuccess(json.submission_id);
    } catch (err: any) {
      setErrorMsg(err.message || "Terjadi kesalahan koneksi. Data isianmu tidak dihapus.");
    } finally {
      setSubmitting(false);
    }
  };

  const buildSummaryText = () => {
    const lines: string[] = [
      `Nomor Pendaftaran: ${registrationNumber || `#${submissionId || "-"}`}`,
      `Posisi: ${recruitment.title}`,
    ];
    for (const q of visibleQuestions) {
      const val = formData[q.field_key];
      if (val !== undefined && val !== null && val !== "") {
        const display =
          typeof val === "boolean"
            ? val
              ? "Ya"
              : "Tidak"
            : Array.isArray(val)
            ? val.join(", ")
            : String(val);
        lines.push(`${q.label}: ${display}`);
      }
    }
    return lines.join("\n");
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildSummaryText());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {}
  };

  if (submitted) {
    const panggilan =
      formData["oprec26_nama_panggilan"] ||
      formData["oprec26_nama_lengkap"] ||
      "Kak";
    const divisiText = selectedDivision || recruitment.title;

    return (
      <div className={styles.successBox}>
        <i className={`bx bx-check-circle ${styles.successIcon}`} />
        <h3 className={styles.successTitle}>Makasih, {panggilan}!</h3>
        {registrationNumber && (
          <div
            style={{
              margin: "12px auto",
              padding: "12px 18px",
              borderRadius: "12px",
              background: "rgba(255, 107, 26, 0.14)",
              border: "1px solid rgba(255, 107, 26, 0.4)",
              display: "inline-block",
            }}
          >
            <div style={{ fontSize: "0.75rem", color: "var(--fg-muted, #cfc6bc)", textTransform: "uppercase" }}>
              Nomormu
            </div>
            <div style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--cv-orange, #ff6b1a)", letterSpacing: "0.05em" }}>
              {registrationNumber}
            </div>
          </div>
        )}
        <p className={styles.successDesc}>
          Pendaftaran untuk <strong>{divisiText}</strong> selesai. Nomormu:{" "}
          <strong>{registrationNumber || `#${submissionId}`}</strong>
          <br />
          Tahap berikutnya adalah seleksi administrasi. Catat nomor pendaftaranmu dan pantau chat LINE dari tim Cavallery.
        </p>
        <div style={{ marginTop: "1.5rem", display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleCopySummary}
            style={{
              padding: "11px 18px",
              borderRadius: "10px",
              border: "1px solid var(--cv-orange, #ff6b1a)",
              background: "rgba(255, 107, 26, 0.12)",
              color: "var(--cv-orange, #ff6b1a)",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <i className={copiedSummary ? "bx bx-check" : "bx bx-copy"} />
            {copiedSummary ? "Ringkasan Disalin!" : "Salin Ringkasan"}
          </button>
          {onCancel && (
            <button type="button" className={styles.submitBtn} onClick={onCancel}>
              Tutup Formulir
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form ref={formTopRef} onSubmit={handleSubmit} className={styles.form} noValidate>
      {/* Honeypot hidden input */}
      <input
        type="text"
        name="_hp_cav"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ display: "none" }}
      />

      {/* Step Progress Header + Hapus Draf */}
      <div
        style={{
          padding: "14px 16px",
          borderRadius: "14px",
          background: "var(--surface, rgba(24, 20, 18, 0.6))",
          border: "1px solid var(--border, rgba(245, 239, 230, 0.14))",
          marginBottom: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            marginBottom: "8px",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              fontSize: "0.78rem",
              fontWeight: 800,
              color: "var(--cv-orange, #ff6b1a)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
            }}
          >
            Langkah {safeStepIndex + 1} dari {steps.length} — {activeStep.title}
          </span>

          <button
            type="button"
            onClick={handleClearDraft}
            style={{
              background: "none",
              border: "none",
              color: "var(--fg-muted, #a3978c)",
              fontSize: "0.76rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              textDecoration: "underline",
            }}
          >
            <i className="bx bx-trash" /> Hapus draf
          </button>
        </div>

        <div
          style={{
            width: "100%",
            height: "6px",
            borderRadius: "999px",
            background: "rgba(255, 255, 255, 0.08)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.round(((safeStepIndex + 1) / steps.length) * 100)}%`,
              height: "100%",
              background: "var(--cv-orange, #ff6b1a)",
              transition: "width 0.25s ease",
            }}
          />
        </div>

        {activeStep.subtitle && (
          <p
            style={{
              margin: "8px 0 0",
              fontSize: "0.8rem",
              color: "var(--fg-muted, #a3978c)",
            }}
          >
            {activeStep.subtitle}
          </p>
        )}
      </div>

      {errorMsg && (
        <div className={styles.errorBox} role="alert">
          <i className="bx bx-error-circle" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* REVIEW STEP */}
      {activeStep.isReview ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {steps
            .filter((s) => !s.isReview)
            .map((sectionStep, sIdx) => (
              <div
                key={sectionStep.id}
                style={{
                  padding: "14px 16px",
                  borderRadius: "14px",
                  background: "var(--surface, rgba(24, 20, 18, 0.6))",
                  border: "1px solid var(--border, rgba(245, 239, 230, 0.14))",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "10px",
                    paddingBottom: "8px",
                    borderBottom: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <strong style={{ color: "var(--cv-orange, #ff6b1a)", fontSize: "0.88rem" }}>
                    {sectionStep.title}
                  </strong>
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(sIdx)}
                    style={{
                      padding: "4px 12px",
                      borderRadius: "8px",
                      border: "1px solid rgba(255, 107, 26, 0.45)",
                      background: "rgba(255, 107, 26, 0.12)",
                      color: "var(--cv-orange, #ff6b1a)",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Ubah
                  </button>
                </div>

                {sectionStep.questions.map((q) => {
                  const v = formData[q.field_key];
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
                      key={q.id}
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.05)",
                        paddingBottom: "7px",
                      }}
                    >
                      <div style={{ fontSize: "0.76rem", color: "var(--fg-muted, #a3978c)", fontWeight: 700 }}>
                        {q.label}
                      </div>
                      <div style={{ fontSize: "0.88rem", color: "var(--fg, #f5efe6)", marginTop: "2px", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                        {display}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

          {!hasOprec26 && recruitment.role_id === "admin" && (
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "12px",
                background: Boolean(formData["kas_agreement"])
                  ? "rgba(255, 107, 26, 0.12)"
                  : "var(--surface, rgba(24, 20, 18, 0.6))",
                border: Boolean(formData["kas_agreement"])
                  ? "1.5px solid var(--cv-orange, #ff6b1a)"
                  : "1.5px solid var(--border, rgba(245, 239, 230, 0.18))",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={Boolean(formData["kas_agreement"])}
                onChange={(e) => handleFieldChange("kas_agreement", e.target.checked)}
                style={{
                  width: "20px",
                  height: "20px",
                  accentColor: "var(--cv-orange, #ff6b1a)",
                  marginTop: "2px",
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: "0.9rem", color: "var(--fg, #f5efe6)", lineHeight: 1.5, fontWeight: 600 }}>
                Saya bersedia membayar uang kas sesuai ketentuan. <span style={{ color: "#ef4444" }}>*</span>
              </span>
            </label>
          )}

          {/* Konfirmasi Akhir Sebelum Kirim */}
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
              padding: "14px 16px",
              borderRadius: "12px",
              background: confirmReady
                ? "rgba(16, 185, 129, 0.12)"
                : "var(--surface, rgba(24, 20, 18, 0.6))",
              border: confirmReady
                ? "1.5px solid #10b981"
                : "1.5px solid var(--border, rgba(245, 239, 230, 0.18))",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={confirmReady}
              onChange={(e) => {
                setConfirmReady(e.target.checked);
                if (e.target.checked && errorMsg) setErrorMsg("");
              }}
              style={{
                width: "20px",
                height: "20px",
                accentColor: "#10b981",
                marginTop: "2px",
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: "0.88rem", color: "var(--fg, #f5efe6)", lineHeight: 1.5, fontWeight: 600 }}>
              Saya sudah meninjau semua data di atas dan yakin isiannya sudah benar untuk dikirim.{" "}
              <span style={{ color: "#ef4444" }}>*</span>
            </span>
          </label>
        </div>
      ) : (
        activeStep.questions.map((q) => {
          const val = formData[q.field_key] ?? "";
          const isRequired = isQuestionRequired(q);
          const fErr = fieldErrors[q.field_key];
          const charLen = typeof val === "string" ? val.trim().length : 0;
          const minChars = q.validation?.min;

          return (
            <div
              key={q.id}
              ref={(el) => {
                fieldRefs.current[q.field_key] = el;
              }}
              className={styles.field}
            >
              <label>
                {q.label} {isRequired && <span title="Wajib Diisi">*</span>}
              </label>
              {q.help_text && <p className={styles.fieldSubtext}>{q.help_text}</p>}

              {q.type === "textarea" ? (
                <>
                  <textarea
                    rows={4}
                    placeholder={q.placeholder || ""}
                    value={val}
                    onChange={(e) => handleFieldChange(q.field_key, e.target.value)}
                    required={isRequired}
                    style={fErr ? { borderColor: "#ef4444" } : undefined}
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      fontSize: "0.74rem",
                      marginTop: "4px",
                      color:
                        minChars && charLen < minChars
                          ? "#f59e0b"
                          : minChars && charLen >= minChars
                          ? "#10b981"
                          : "var(--fg-muted, #a3978c)",
                    }}
                  >
                    {minChars ? `${charLen}/${minChars} karakter` : `${charLen} karakter`}
                  </div>
                </>
              ) : q.type === "select" ? (
                <select
                  value={val}
                  onChange={(e) => handleFieldChange(q.field_key, e.target.value)}
                  required={isRequired}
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
                    .map((opt, idx) => (
                      <option key={idx} value={opt}>
                        {opt}
                      </option>
                    ))}
                </select>
              ) : q.type === "radio" ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "6px" }}>
                  {q.options?.map((opt, idx) => {
                    const isSelected = val === opt;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleFieldChange(q.field_key, opt)}
                        style={{
                          padding: "10px 16px",
                          borderRadius: "12px",
                          border: isSelected
                            ? "2px solid var(--cv-orange, #ff6b1a)"
                            : "1.5px solid var(--border, rgba(245, 239, 230, 0.15))",
                          background: isSelected
                            ? "rgba(255, 107, 26, 0.15)"
                            : "var(--surface, rgba(24, 20, 18, 0.6))",
                          color: isSelected ? "var(--cv-orange, #ff6b1a)" : "var(--fg, #f5efe6)",
                          fontWeight: isSelected ? 700 : 500,
                          fontSize: "0.9rem",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <i
                          className={isSelected ? "bx bx-radio-circle-marked" : "bx bx-radio-circle"}
                          style={{ fontSize: "1.2rem" }}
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
                      gap: "12px",
                      padding: "12px 14px",
                      borderRadius: "12px",
                      background: Boolean(val)
                        ? "rgba(255, 107, 26, 0.12)"
                        : "var(--surface, rgba(24, 20, 18, 0.6))",
                      border: fErr
                        ? "1.5px solid #ef4444"
                        : Boolean(val)
                        ? "1.5px solid var(--cv-orange, #ff6b1a)"
                        : "1.5px solid var(--border, rgba(245, 239, 230, 0.15))",
                      cursor: "pointer",
                      marginTop: "6px",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={() => handleCheckboxToggle(q.field_key, "", true)}
                      style={{
                        width: "20px",
                        height: "20px",
                        accentColor: "var(--cv-orange, #ff6b1a)",
                        marginTop: "2px",
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontSize: "0.92rem", color: "var(--fg, #f5efe6)", lineHeight: 1.5 }}>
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
                          : "repeat(auto-fill, minmax(180px, 1fr))",
                      gap: "10px",
                      marginTop: "6px",
                    }}
                  >
                    {q.options.map((opt, idx) => {
                      const currentArray = Array.isArray(val) ? val : [];
                      const isChecked = currentArray.includes(opt);
                      return (
                        <label
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "10px",
                            padding: "10px 14px",
                            borderRadius: "12px",
                            background: isChecked
                              ? "rgba(255, 107, 26, 0.12)"
                              : "var(--surface, rgba(24, 20, 18, 0.6))",
                            border: fErr && !isChecked
                              ? "1.5px solid #ef4444"
                              : isChecked
                              ? "1.5px solid var(--cv-orange, #ff6b1a)"
                              : "1.5px solid var(--border, rgba(245, 239, 230, 0.15))",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleCheckboxToggle(q.field_key, opt, false)}
                            style={{
                              width: "18px",
                              height: "18px",
                              accentColor: "var(--cv-orange, #ff6b1a)",
                              marginTop: "2px",
                              flexShrink: 0,
                            }}
                          />
                          <span style={{ fontSize: "0.88rem", color: "var(--fg, #f5efe6)", lineHeight: 1.45 }}>
                            {opt}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )
              ) : q.type === "social_handle" ? (
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <span
                    style={{
                      position: "absolute",
                      left: "14px",
                      fontWeight: 700,
                      color: "var(--cv-orange, #ff6b1a)",
                    }}
                  >
                    @
                  </span>
                  <input
                    type="text"
                    placeholder={q.placeholder || "username"}
                    value={typeof val === "string" ? val.replace(/^@/, "") : ""}
                    onChange={(e) => handleFieldChange(q.field_key, `@${e.target.value.replace(/^@/, "")}`)}
                    style={{ paddingLeft: "34px", width: "100%", ...(fErr ? { borderColor: "#ef4444" } : {}) }}
                    required={isRequired}
                  />
                </div>
              ) : (
                <input
                  type={q.type === "phone" ? "tel" : q.type === "file" ? "url" : q.type}
                  placeholder={q.type === "file" ? "https://drive.google.com/..." : q.placeholder || ""}
                  value={val}
                  onChange={(e) => handleFieldChange(q.field_key, e.target.value)}
                  required={isRequired}
                  style={fErr ? { borderColor: "#ef4444" } : undefined}
                />
              )}

              {fErr && (
                <div
                  style={{
                    marginTop: "6px",
                    fontSize: "0.8rem",
                    color: "#f87171",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <i className="bx bx-error-circle" />
                  <span>{fErr}</span>
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Navigation Buttons */}
      <div
        style={{
          marginTop: "1rem",
          display: "flex",
          gap: "12px",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: "10px" }}>
          {!isFirstStep ? (
            <button
              type="button"
              onClick={handlePrevStep}
              style={{
                padding: "11px 18px",
                borderRadius: "10px",
                border: "1px solid var(--border, rgba(245, 239, 230, 0.2))",
                background: "transparent",
                color: "var(--fg, #f5efe6)",
                fontSize: "0.92rem",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                minHeight: "44px",
              }}
            >
              <i className="bx bx-left-arrow-alt" /> Sebelumnya
            </button>
          ) : (
            onCancel && (
              <button
                type="button"
                className={styles.closeBtn}
                onClick={onCancel}
                style={{
                  position: "static",
                  width: "auto",
                  height: "auto",
                  padding: "10px 18px",
                  borderRadius: "10px",
                  fontSize: "0.95rem",
                  fontWeight: 600,
                }}
              >
                Batal
              </button>
            )
          )}
        </div>

        {!isLastStep ? (
          <button
            type="button"
            className={styles.submitBtn}
            onClick={handleNextStep}
            style={{ width: "auto", minWidth: "170px" }}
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
              minWidth: "190px",
              opacity: !confirmReady && !submitting ? 0.55 : 1,
              cursor: !confirmReady && !submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting ? (
              <>
                <i className="bx bx-loader-alt bx-spin" /> Mengirimkan...
              </>
            ) : (
              <>
                <i className="bx bx-send" /> Kirim Pendaftaran
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}
