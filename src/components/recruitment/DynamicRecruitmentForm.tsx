"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import type { Recruitment, RecruitmentQuestion } from "@/lib/dynamicRecruitment";
import styles from "@/app/join/page.module.css";

interface DynamicRecruitmentFormProps {
  recruitment: Recruitment;
  questions: RecruitmentQuestion[];
  initialDivision?: string;
  onSuccess?: (submissionId: number) => void;
  onCancel?: () => void;
}

const DIVISION_PREFIX_MAP: Record<string, string> = {
  "Koordinator Lapangan (Korlap)": "oprec26_korlap_",
  "Social Media (Content Planner)": "oprec26_socmed_",
  "Designer": "oprec26_design_",
  "Designer Esport": "oprec26_desport_",
  "Admin Esport": "oprec26_aesport_",
  "Video Editor": "oprec26_video_",
  "Humas & Moderator": "oprec26_komunitas_",
  "Usulan Sendiri": "oprec26_usulan_",
};

const CARD_TO_FORM_DIVISION_MAP: Record<string, string> = {
  "Lapangan & Event": "Koordinator Lapangan (Korlap)",
  "Media": "Social Media (Content Planner)",
  "Kreatif": "Designer",
  "eSports": "Admin Esport",
  "Komunitas": "Humas & Moderator",
  "Usulan Sendiri": "Usulan Sendiri",
};

const ALL_DIVISION_PREFIXES = Object.values(DIVISION_PREFIX_MAP);

function isDivisionSpecificQuestion(fieldKey: string): boolean {
  return ALL_DIVISION_PREFIXES.some((prefix) => fieldKey.startsWith(prefix));
}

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
  onSuccess,
  onCancel,
}: DynamicRecruitmentFormProps) {
  const draftStorageKey = `cava_join_draft_${recruitment.id}`;
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState<number | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState<string>("");
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const formTopRef = useRef<HTMLFormElement>(null);

  // Honeypot field for anti-bot
  const [honeypot, setHoneypot] = useState("");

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
    () =>
      [...questions]
        .filter((q) => !q.field_key.toLowerCase().includes("teknologi"))
        .sort((a, b) => a.sort_order - b.sort_order),
    [questions]
  );

  // Selected division
  const selectedDivision: string =
    formData["oprec26_divisi"] || formData["division"] || "";
  const activeDivisionPrefix = DIVISION_PREFIX_MAP[selectedDivision] || "";

  // Filter questions: only show division-specific questions matching selectedDivision
  const visibleQuestions = useMemo(() => {
    return sortedQuestions.filter((q) => {
      if (!isDivisionSpecificQuestion(q.field_key)) return true;
      if (!activeDivisionPrefix) return false;
      return q.field_key.startsWith(activeDivisionPrefix);
    });
  }, [sortedQuestions, activeDivisionPrefix]);

  // Build multi-step pages + Review Step
  const steps: FormStep[] = useMemo(() => {
    const hasOprec26 = sortedQuestions.some((q) => q.field_key.startsWith("oprec26_"));
    const built: FormStep[] = [];

    if (hasOprec26) {
      const personalQuestions = visibleQuestions.filter(
        (q) => !q.field_key.startsWith("oprec26_") && q.field_key !== "kas_agreement"
      );
      const generalQuestions = visibleQuestions.filter((q) =>
        q.field_key.startsWith("oprec26_umum_")
      );
      const divisionSelectorAndQuestions = visibleQuestions.filter(
        (q) =>
          q.field_key === "oprec26_divisi" || isDivisionSpecificQuestion(q.field_key)
      );
      const otherOprecQuestions = visibleQuestions.filter(
        (q) =>
          q.field_key.startsWith("oprec26_") &&
          !q.field_key.startsWith("oprec26_umum_") &&
          q.field_key !== "oprec26_divisi" &&
          !isDivisionSpecificQuestion(q.field_key)
      );

      if (personalQuestions.length > 0) {
        built.push({
          id: "personal",
          title: "Data Diri",
          subtitle: "Lengkapi informasi dasar diri Anda terlebih dahulu.",
          questions: personalQuestions,
        });
      }
      if (generalQuestions.length > 0) {
        built.push({
          id: "general",
          title: "Bagian A: Pertanyaan Umum",
          subtitle: "Wajib diisi oleh seluruh pendaftar admin Cavallery.",
          questions: generalQuestions,
        });
      }
      if (divisionSelectorAndQuestions.length > 0 || otherOprecQuestions.length > 0) {
        built.push({
          id: "division",
          title: selectedDivision
            ? `Bagian B: ${selectedDivision}`
            : "Bagian B: Pilih Divisi & Pertanyaan Khusus",
          subtitle: selectedDivision
            ? `Jawab pertanyaan khusus untuk divisi ${selectedDivision}.`
            : "Pilih divisi yang Anda lamar untuk menampilkan pertanyaan khusus divisinya.",
          questions: [...divisionSelectorAndQuestions, ...otherOprecQuestions],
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

    // Final Review & Agreement Step
    built.push({
      id: "review",
      title: "Tinjau & Persetujuan",
      subtitle: "Periksa kembali seluruh isian Anda sebelum mengirimkan formulir.",
      questions: [],
      isReview: true,
    });

    return built;
  }, [sortedQuestions, visibleQuestions, selectedDivision]);

  const safeStepIndex = Math.min(currentStep, Math.max(0, steps.length - 1));
  const activeStep = steps[safeStepIndex];
  const isFirstStep = safeStepIndex === 0;
  const isLastStep = safeStepIndex === steps.length - 1;

  const handleFieldChange = (key: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
    if (errorMsg) setErrorMsg("");
  };

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {}
    setFormData({});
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
        } else {
          return { ...prev, [key]: [...currentList, option] };
        }
      });
    }
    if (errorMsg) setErrorMsg("");
  };

  const handleFileUpload = async (key: string, file: File, validation: any) => {
    const maxMB = validation?.maxSizeMB || 5;
    if (file.size > maxMB * 1024 * 1024) {
      setErrorMsg(`Ukuran file "${file.name}" melebihi batas maksimal ${maxMB}MB.`);
      return;
    }

    setUploadingField(key);
    setErrorMsg("");

    try {
      const data = new FormData();
      data.append("file", file);

      const res = await fetch("/api/admin/media/upload-local", {
        method: "POST",
        body: data,
      });

      if (res.ok) {
        const json = await res.json();
        const url = json.url || json.public_url || json.path || "";
        handleFieldChange(key, url);
      } else {
        handleFieldChange(key, file.name);
      }
    } catch {
      handleFieldChange(key, file.name);
    } finally {
      setUploadingField(null);
    }
  };

  const validateQuestions = (list: RecruitmentQuestion[]): boolean => {
    for (const q of list) {
      const val = formData[q.field_key];
      const mustFill =
        Boolean(q.is_required) ||
        (Boolean(activeDivisionPrefix) && q.field_key.startsWith(activeDivisionPrefix));

      if (mustFill) {
        if (
          val === undefined ||
          val === null ||
          (typeof val === "string" && val.trim() === "") ||
          (Array.isArray(val) && val.length === 0) ||
          (q.type === "checkbox" && (val === false || val === 0 || val === "false"))
        ) {
          setErrorMsg(`"${q.label}" wajib diisi.`);
          return false;
        }
      }

      if (val !== undefined && val !== null && val !== "") {
        if (q.type === "email" && typeof val === "string") {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(val.trim())) {
            setErrorMsg(`Format email tidak valid pada "${q.label}".`);
            return false;
          }
        }

        if (q.type === "phone" && typeof val === "string") {
          const phoneClean = val.replace(/\D/g, "");
          if (phoneClean.length < 8 || phoneClean.length > 16) {
            setErrorMsg(`Nomor telepon pada "${q.label}" harus antara 8 - 16 digit.`);
            return false;
          }
        }

        if (q.type === "number") {
          const num = Number(val);
          if (isNaN(num)) {
            setErrorMsg(`"${q.label}" harus berupa angka.`);
            return false;
          }
          if (q.validation?.min !== undefined && num < q.validation.min) {
            setErrorMsg(`Nilai "${q.label}" minimal ${q.validation.min}.`);
            return false;
          }
          if (q.validation?.max !== undefined && num > q.validation.max) {
            setErrorMsg(`Nilai "${q.label}" maksimal ${q.validation.max}.`);
            return false;
          }
        }

        if (typeof val === "string" && (q.type === "text" || q.type === "textarea")) {
          if (q.validation?.min !== undefined && val.trim().length < q.validation.min) {
            setErrorMsg(`"${q.label}" minimal ${q.validation.min} karakter.`);
            return false;
          }
          if (q.validation?.max !== undefined && val.trim().length > q.validation.max) {
            setErrorMsg(`"${q.label}" maksimal ${q.validation.max} karakter.`);
            return false;
          }
        }

        if (q.validation?.regex && typeof val === "string") {
          try {
            const reg = new RegExp(q.validation.regex);
            if (!reg.test(val)) {
              setErrorMsg(q.validation.customError || `Format isian "${q.label}" tidak valid.`);
              return false;
            }
          } catch {}
        }
      }
    }
    return true;
  };

  const scrollFormTop = () => {
    formTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleNextStep = () => {
    if (!validateQuestions(activeStep.questions)) return;
    setErrorMsg("");
    setCurrentStep((s) => Math.min(steps.length - 1, s + 1));
    scrollFormTop();
  };

  const handlePrevStep = () => {
    setErrorMsg("");
    setCurrentStep((s) => Math.max(0, s - 1));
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

    // Validate required kas agreement
    if (!formData["kas_agreement"]) {
      setErrorMsg('Anda wajib menyetujui pernyataan: "Saya bersedia membayar uang kas sesuai ketentuan."');
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    const visibleKeys = new Set(visibleQuestions.map((q) => q.field_key));
    const filteredAnswers: Record<string, any> = {
      kas_agreement: Boolean(formData["kas_agreement"]),
    };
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
        throw new Error(json.message || "Gagal mengirimkan formulir. Data Anda tetap tersimpan.");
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
      // On error: keep formData and localStorage draft intact
      setErrorMsg(err.message || "Terjadi kesalahan koneksi. Data isian Anda tidak dihapus.");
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
        lines.push(`${q.label}: ${Array.isArray(val) ? val.join(", ") : String(val)}`);
      }
    }
    lines.push("Persetujuan Kas: Bersedia membayar uang kas sesuai ketentuan.");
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
    return (
      <div className={styles.successBox}>
        <i className={`bx bx-check-circle ${styles.successIcon}`} />
        <h3 className={styles.successTitle}>Pendaftaran Berhasil Dikirim!</h3>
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
              Nomor Pendaftaran Anda
            </div>
            <div style={{ fontSize: "1.35rem", fontWeight: 900, color: "var(--cv-orange, #ff6b1a)", letterSpacing: "0.05em" }}>
              {registrationNumber}
            </div>
          </div>
        )}
        <p className={styles.successDesc}>
          Terima kasih telah mendaftar pada <strong>{recruitment.title}</strong>.
          <br />
          Data formulir Anda telah tersimpan dengan aman dan akan diperiksa oleh tim Cavallery. Catat nomor pendaftaran di atas dan pantau pesan masuk LINE Anda.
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
          <div
            style={{
              padding: "16px",
              borderRadius: "14px",
              background: "var(--surface, rgba(24, 20, 18, 0.6))",
              border: "1px solid var(--border, rgba(245, 239, 230, 0.14))",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              maxHeight: "340px",
              overflowY: "auto",
            }}
          >
            {visibleQuestions
              .filter((q) => q.field_key !== "kas_agreement")
              .map((q) => {
                const v = formData[q.field_key];
                const display =
                  v === undefined || v === null || v === ""
                    ? "-"
                    : Array.isArray(v)
                    ? v.join(", ")
                    : String(v);
                return (
                  <div
                    key={q.id}
                    style={{
                      borderBottom: "1px solid rgba(255,255,255,0.06)",
                      paddingBottom: "8px",
                    }}
                  >
                    <div style={{ fontSize: "0.78rem", color: "var(--fg-muted, #a3978c)", fontWeight: 700 }}>
                      {q.label}
                    </div>
                    <div style={{ fontSize: "0.9rem", color: "var(--fg, #f5efe6)", marginTop: "3px", whiteSpace: "pre-wrap" }}>
                      {display}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Persetujuan Uang Kas */}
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
        </div>
      ) : (
        activeStep.questions.map((q) => {
          const val = formData[q.field_key] ?? "";
          const isRequired =
            Boolean(q.is_required) ||
            (Boolean(activeDivisionPrefix) && q.field_key.startsWith(activeDivisionPrefix));

          return (
            <div key={q.id} className={styles.field}>
              <label>
                {q.label} {isRequired && <span title="Wajib Diisi">*</span>}
              </label>
              {q.help_text && <p className={styles.fieldSubtext}>{q.help_text}</p>}

              {q.type === "textarea" ? (
                <textarea
                  rows={4}
                  placeholder={q.placeholder || ""}
                  value={val}
                  onChange={(e) => handleFieldChange(q.field_key, e.target.value)}
                  required={isRequired}
                />
              ) : q.type === "select" ? (
                <select
                  value={val}
                  onChange={(e) => handleFieldChange(q.field_key, e.target.value)}
                  required={isRequired}
                >
                  <option value="">-- Pilih {q.label} --</option>
                  {q.options
                    ?.filter((opt) => !opt.toLowerCase().includes("teknologi"))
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
                      border: Boolean(val)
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
                      gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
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
                            alignItems: "center",
                            gap: "10px",
                            padding: "10px 14px",
                            borderRadius: "12px",
                            background: isChecked
                              ? "rgba(255, 107, 26, 0.12)"
                              : "var(--surface, rgba(24, 20, 18, 0.6))",
                            border: isChecked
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
                            }}
                          />
                          <span style={{ fontSize: "0.88rem", color: "var(--fg, #f5efe6)" }}>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                )
              ) : q.type === "file" ? (
                <div>
                  <input
                    type="file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(q.field_key, f, q.validation);
                    }}
                    disabled={uploadingField === q.field_key}
                    accept={q.validation?.fileTypes?.join(",") || undefined}
                  />
                  {uploadingField === q.field_key && (
                    <p style={{ fontSize: "0.8rem", color: "var(--cv-orange, #ff6b1a)", marginTop: "4px" }}>
                      <i className="bx bx-loader-alt bx-spin" /> Sedang mengunggah file...
                    </p>
                  )}
                  {val && typeof val === "string" && (
                    <p style={{ fontSize: "0.8rem", color: "#10b981", marginTop: "4px" }}>
                      <i className="bx bx-check-circle" /> File terpasang: {val}
                    </p>
                  )}
                </div>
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
                    style={{ paddingLeft: "34px", width: "100%" }}
                    required={isRequired}
                  />
                </div>
              ) : (
                <input
                  type={q.type === "phone" ? "tel" : q.type}
                  placeholder={q.placeholder || ""}
                  value={val}
                  onChange={(e) => handleFieldChange(q.field_key, e.target.value)}
                  required={isRequired}
                />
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
            disabled={submitting || Boolean(uploadingField)}
            style={{ width: "auto", minWidth: "190px" }}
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
