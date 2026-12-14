"use client";

import { useEffect, useState, useCallback } from "react";
import styles from "./page.module.css";
import DynamicRecruitmentForm from "@/components/recruitment/DynamicRecruitmentForm";
import type { Recruitment, RecruitmentQuestion } from "@/lib/dynamicRecruitment";
import {
  DEFAULT_JOIN_PAGE_MASTER_DATA,
  type JoinPageMasterData,
} from "@/lib/joinPageDefaults";

const ROLES_INFO: Record<
  string,
  {
    icon: string;
    iconBg: string;
    color: string;
    perks: string[];
  }
> = {
  member: {
    icon: "bx-user-pin",
    iconBg: "rgba(235, 116, 37, 0.12)",
    color: "#eb7425",
    perks: [
      "Akses grup koordinasi LINE resmi",
      "Prioritas proyek ulang tahun & Request Hour",
      "Keluarga besar Cavallery se-Indonesia",
    ],
  },
  admin: {
    icon: "bx-shield-quarter",
    iconBg: "var(--gold-dim, rgba(180, 83, 9, 0.12))",
    color: "var(--gold, #b45309)",
    perks: [
      "Menjadi bagian dari perjalanan kepengurusan Cavallery",
      "Pengembangan skill sesuai posisi (Editor, Sosmed, Esport)",
      "Berkolaborasi, membangun networking, dan ruang berkreasi.",
    ],
  },
  volunteer: {
    icon: "bx-donate-heart",
    iconBg: "rgba(227, 109, 31, 0.12)",
    color: "#e36d1f",
    perks: [
      "Pelaksana project event & perayaan Seitansai Erine",
      "Persiapan, pengaturan area, & pendampingan project",
      "Briefing resmi & koordinasi bersama panitia Cavallery",
    ],
  },
};

export default function JoinPage() {
  const [recruitments, setRecruitments] = useState<Recruitment[]>([]);
  const [loading, setLoading] = useState(true);

  // Active Selected Recruitment Modal State
  const [activeRecruitment, setActiveRecruitment] = useState<Recruitment | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<RecruitmentQuestion[]>([]);
  const [initialDivisionForForm, setInitialDivisionForForm] = useState<string>("");
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [fetchError, setFetchError] = useState("");
  const [masterData, setMasterData] = useState<JoinPageMasterData>(
    DEFAULT_JOIN_PAGE_MASTER_DATA
  );
  const [openDivisionId, setOpenDivisionId] = useState<string | null>(
    DEFAULT_JOIN_PAGE_MASTER_DATA.divisions[0]?.id || null
  );
  const [openFaqKey, setOpenFaqKey] = useState<string | null>(null);

  const loadActiveRecruitments = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const res = await fetch("/api/recruitment/active?include_closed=1&t=" + Date.now());
      if (!res.ok) {
        throw new Error("Gagal memuat data pendaftaran dari server.");
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setRecruitments(json.data);
        return;
      }
      throw new Error(json.message || "Data pendaftaran tidak tersedia.");
    } catch (err: any) {
      console.error("Gagal memuat rekrutmen:", err);
      setFetchError(err?.message || "Gagal memuat data recruitment. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActiveRecruitments();
    fetch("/api/recruitment/master-data?t=" + Date.now())
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setMasterData(json.data);
        }
      })
      .catch(() => {});
  }, [loadActiveRecruitments]);

  // Buka Form Rekrutmen Tertentu (dipanggil dari detail divisi)
  const handleOpenForm = async (rec: Recruitment, preselectedDivision = "") => {
    setInitialDivisionForForm(preselectedDivision);
    setActiveRecruitment(rec);
    setLoadingQuestions(true);
    setLoadError("");

    try {
      const res = await fetch(`/api/recruitment/${rec.slug}?t=${Date.now()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setActiveQuestions(json.data.questions || []);
          return;
        }
      }
      throw new Error("Gagal mengambil formulir pertanyaan.");
    } catch (err: any) {
      setLoadError(err.message || "Gagal memuat formulir.");
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleOpenDivisionApply = (divisionName: string) => {
    const adminRec =
      recruitments.find((r) => r.role_id === "admin" && Boolean(r.is_active)) ||
      recruitments.find((r) => r.role_id === "admin");
    if (adminRec && Boolean(adminRec.is_active)) {
      handleOpenForm(adminRec, divisionName);
    }
  };

  const handleCloseModal = () => {
    setActiveRecruitment(null);
    setActiveQuestions([]);
    setInitialDivisionForForm("");
    setLoadError("");
  };

  return (
    <div className={styles.page}>
      {/* Hero Header */}
      <div className={styles.hero}>
        <div className={styles.heroBg} />
        <div className={styles.heroInner}>
          <div className="badge">
            <i className="fa-solid fa-chess-knight" /> Official Fanbase Recruitment
          </div>
          <h1 className={styles.heroTitle}>
            Bergabung Bersama Komunitas <span className="textGold">Cavallery</span>
          </h1>
          <p className={styles.heroSub}>
            Tentukan peranmu dalam mendukung, merayakan, dan berbagi keceriaan bersama Erine JKT48.
          </p>
        </div>
      </div>

      <div className={styles.content}>
        {loading ? (
          <div className={styles.loadingWrapper}>
            <i className="bx bx-loader-alt bx-spin" />
            <p>Memuat informasi recruitment...</p>
          </div>
        ) : fetchError ? (
          <div
            style={{
              padding: "3rem 1.5rem",
              textAlign: "center",
              background: "var(--surface, rgba(24, 20, 18, 0.7))",
              borderRadius: "18px",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              maxWidth: "560px",
              margin: "2rem auto",
            }}
          >
            <i className="bx bx-error-circle" style={{ fontSize: "2.8rem", color: "#ef4444" }} />
            <h3 style={{ margin: "12px 0 6px", color: "var(--fg, #f5efe6)" }}>
              Gagal Memuat Data Pendaftaran
            </h3>
            <p style={{ margin: "0 0 18px", color: "var(--fg-muted, #a3978c)", fontSize: "0.92rem" }}>
              {fetchError}
            </p>
            <button
              type="button"
              className={styles.applyBtn}
              style={{ maxWidth: "200px", margin: "0 auto" }}
              onClick={loadActiveRecruitments}
            >
              <i className="bx bx-refresh" /> Coba Lagi
            </button>
          </div>
        ) : recruitments.length === 0 ? (
          <div
            style={{
              padding: "4rem 1.5rem",
              textAlign: "center",
              background: "var(--surface, rgba(24, 20, 18, 0.6))",
              borderRadius: "18px",
              border: "1px dashed var(--border, rgba(255,255,255,0.15))",
              maxWidth: "600px",
              margin: "2rem auto",
            }}
          >
            <i className="bx bx-calendar-x" style={{ fontSize: "3rem", color: "var(--cv-orange, #ff6b1a)" }} />
            <h3 style={{ margin: "16px 0 8px", color: "var(--fg, #f5efe6)" }}>
              Belum Ada Recruitment Dibuka
            </h3>
            <p style={{ margin: 0, color: "var(--fg-muted, #a3978c)", fontSize: "0.95rem" }}>
              Saat ini seluruh periode pendaftaran sedang ditutup. Pantau pengumuman resmi di media sosial kami untuk jadwal pembukaan pendaftaran berikutnya.
            </p>
          </div>
        ) : (
          <div className={styles.cardsGrid}>
            {recruitments.map((rec) => {
              const roleKey = rec.role_id || "member";
              const info = ROLES_INFO[roleKey] || {
                icon: "bx-user",
                iconBg: "rgba(180, 83, 9, 0.1)",
                color: "#b45309",
                perks: [
                  "Akses koordinasi fanbase resmi Cavallery",
                  "Kesempatan berpartisipasi dalam event dan project khusus",
                ],
              };
              const isOpen = Boolean(rec.is_active);

              return (
                <div key={rec.id} className={styles.roleCard}>
                  <div className={styles.cardHeader}>
                    <div
                      className={styles.iconCircle}
                      style={{ background: info.iconBg, color: info.color }}
                    >
                      <i className={`bx ${info.icon}`} />
                    </div>
                    <div className={styles.statusBadgeWrap}>
                      {isOpen ? (
                        <span className={styles.badgeOpen}>
                          <span className={styles.pulseDot} /> Dibuka
                        </span>
                      ) : (
                        <span className={styles.badgeClosed}>Ditutup</span>
                      )}
                    </div>
                  </div>

                  <h3 className={styles.roleTitle}>{rec.title}</h3>
                  <p className={styles.roleDesc}>
                    {roleKey === "admin"
                      ? "Pendaftaran resmi pengurus/admin Cavallery: lapangan & event, media, kreatif, eSports, komunitas, atau usulan Anda sendiri."
                      : rec.description || "Pendaftaran resmi komunitas Cavallery."}
                  </p>

                  <div className={styles.perksList}>
                    <div className={styles.perksHeading}>Keuntungan / Benefit:</div>
                    {info.perks.map((perk, idx) => (
                      <div key={idx} className={styles.perkItem}>
                        <i className="bx bx-check" />
                        <span>{perk}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className={`${styles.applyBtn} ${!isOpen ? styles.btnDisabled : ""}`}
                    disabled={!isOpen}
                    onClick={() => handleOpenForm(rec)}
                  >
                    {isOpen ? (
                      <>
                        Daftar Sekarang <i className="bx bx-right-arrow-alt" />
                      </>
                    ) : (
                      "Pendaftaran Ditutup"
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ─── INFO TAMBAHAN: SYARAT, DIVISI, ALUR SELEKSI & FAQ ─── */}
        <div style={{ marginTop: "3.5rem", display: "flex", flexDirection: "column", gap: "3rem" }}>
          {/* 1. SYARAT PENDAFTARAN (3 KATEGORI BERNOMOR) */}
          <section
            style={{
              background: "var(--surface, rgba(24, 20, 18, 0.72))",
              border: "1px solid var(--border, rgba(245, 239, 230, 0.12))",
              borderRadius: "20px",
              padding: "28px 24px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: "1.45rem",
                fontWeight: 800,
                color: "var(--fg, #f5efe6)",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <i className="bx bx-check-shield" style={{ color: "var(--cv-orange, #ff6b1a)" }} />
              Syarat Pendaftaran
            </h2>

            {[
              {
                title: "Syarat Pendaftaran Admin Cavallery",
                icon: "bx bx-shield-quarter",
                items:
                  masterData.adminRequirements && masterData.adminRequirements.length > 0
                    ? masterData.adminRequirements
                    : masterData.requirements,
              },
              {
                title: "Syarat Pendaftaran Member Cavallery",
                icon: "bx bx-user-pin",
                items: masterData.memberRequirements || [],
              },
              {
                title: "Syarat Pendaftaran Volunteer Cavallery",
                icon: "bx bx-donate-heart",
                items: masterData.volunteerRequirements || [],
              },
            ]
              .filter((grp) => grp.items.length > 0)
              .map((grp, gIdx) => (
                <div
                  key={gIdx}
                  style={{
                    padding: "18px 20px",
                    borderRadius: "14px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(245, 239, 230, 0.1)",
                  }}
                >
                  <h3
                    style={{
                      margin: "0 0 12px",
                      fontSize: "1.05rem",
                      fontWeight: 800,
                      color: "var(--cv-orange, #ff6b1a)",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <i className={grp.icon} />
                    {grp.title}
                  </h3>
                  <ol
                    style={{
                      margin: 0,
                      paddingLeft: "22px",
                      listStyleType: "decimal",
                      listStylePosition: "outside",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      color: "var(--fg-muted, #cfc6bc)",
                      fontSize: "0.94rem",
                      lineHeight: 1.6,
                    }}
                  >
                    {grp.items.map((req, idx) => (
                      <li key={idx} style={{ display: "list-item" }}>
                        {req}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
          </section>

          {/* 2. PILIH DIVISI */}
          <section>
            <div style={{ marginBottom: "18px" }}>
              <h2
                style={{
                  margin: "0 0 6px",
                  fontSize: "1.55rem",
                  fontWeight: 800,
                  color: "var(--fg, #f5efe6)",
                }}
              >
                Pilih divisi
              </h2>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--fg-muted, #a3978c)" }}>
                Ketuk divisi untuk lihat sub-divisi dan tugasnya.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: "14px",
              }}
            >
              {masterData.divisions.map((div) => {
                const isExpanded = openDivisionId === div.id;
                return (
                  <button
                    key={div.id}
                    type="button"
                    onClick={() => setOpenDivisionId(isExpanded ? null : div.id)}
                    style={{
                      textAlign: "left",
                      padding: "18px 20px",
                      borderRadius: "16px",
                      border: isExpanded
                        ? "1.5px solid var(--cv-orange, #ff6b1a)"
                        : "1px solid var(--border, rgba(245, 239, 230, 0.12))",
                      background: isExpanded
                        ? "rgba(255, 107, 26, 0.08)"
                        : "var(--surface, rgba(24, 20, 18, 0.72))",
                      color: "var(--fg, #f5efe6)",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        width: "100%",
                      }}
                    >
                      <span style={{ fontWeight: 800, fontSize: "1.05rem" }}>{div.name}</span>
                      <i
                        className={`bx ${isExpanded ? "bx-chevron-up" : "bx-chevron-down"}`}
                        style={{ color: "var(--cv-orange, #ff6b1a)", fontSize: "1.3rem" }}
                      />
                    </div>
                    <div style={{ fontSize: "0.86rem", color: "var(--fg-muted, #a3978c)" }}>
                      {div.summary}
                    </div>
                    <div
                      style={{
                        fontSize: "0.8rem",
                        fontWeight: 700,
                        color: "var(--cv-orange, #ff6b1a)",
                      }}
                    >
                      {div.subDivisions.join(" · ")}
                    </div>
                    {isExpanded && (
                      <div
                        style={{
                          marginTop: "6px",
                          paddingTop: "10px",
                          borderTop: "1px solid rgba(245, 239, 230, 0.1)",
                          fontSize: "0.84rem",
                          color: "var(--fg-muted, #d6cdc4)",
                          lineHeight: 1.55,
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        {div.tasks && <div>{div.tasks}</div>}
                        {recruitments.some((r) => r.role_id === "admin" && Boolean(r.is_active)) && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDivisionApply(div.name);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                handleOpenDivisionApply(div.name);
                              }
                            }}
                            style={{
                              alignSelf: "flex-start",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "9px 16px",
                              borderRadius: "10px",
                              background: "var(--cv-orange, #ff6b1a)",
                              color: "#ffffff",
                              fontWeight: 800,
                              fontSize: "0.84rem",
                              cursor: "pointer",
                            }}
                          >
                            Daftar di sini <i className="bx bx-right-arrow-alt" />
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. ALUR SELEKSI */}
          <section>
            <div style={{ marginBottom: "18px" }}>
              <h2
                style={{
                  margin: "0 0 6px",
                  fontSize: "1.55rem",
                  fontWeight: 800,
                  color: "var(--fg, #f5efe6)",
                }}
              >
                Alur seleksi
              </h2>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--fg-muted, #a3978c)" }}>
                Enam tahap, dibaca dari atas ke bawah.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {masterData.selectionSteps.map((st, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    gap: "16px",
                    alignItems: "flex-start",
                    padding: "18px 20px",
                    borderRadius: "16px",
                    background: "var(--surface, rgba(24, 20, 18, 0.72))",
                    border: "1px solid var(--border, rgba(245, 239, 230, 0.12))",
                  }}
                >
                  <div
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "12px",
                      background: "rgba(255, 107, 26, 0.14)",
                      border: "1px solid rgba(255, 107, 26, 0.3)",
                      color: "var(--cv-orange, #ff6b1a)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "1.35rem",
                      flexShrink: 0,
                    }}
                  >
                    {(() => {
                      const fallbackIcons = [
                        "bx bx-edit-alt",
                        "bx bx-search-alt",
                        "bx bx-headphone",
                        "bx bx-check-double",
                        "bx bx-bell",
                        "bx bx-rocket",
                      ];
                      const iconClass =
                        st.icon && st.icon.includes("bx")
                          ? st.icon
                          : fallbackIcons[idx % fallbackIcons.length];
                      return <i className={iconClass} />;
                    })()}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        color: "var(--cv-orange, #ff6b1a)",
                        marginBottom: "4px",
                      }}
                    >
                      {st.stageLabel}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--fg, #f5efe6)" }}>
                      {st.title}
                    </div>
                    <p
                      style={{
                        margin: "4px 0 8px",
                        fontSize: "0.9rem",
                        color: "var(--fg-muted, #cfc6bc)",
                        lineHeight: 1.5,
                      }}
                    >
                      {st.description}
                    </p>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "4px 10px",
                        borderRadius: "8px",
                        background: "rgba(255, 255, 255, 0.05)",
                        fontSize: "0.8rem",
                        color: "var(--fg, #f5efe6)",
                      }}
                    >
                      <strong style={{ color: "var(--cv-orange, #ff6b1a)" }}>Tindakan Anda:</strong>{" "}
                      {st.userAction}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. PERTANYAAN YANG SERING MUNCUL (FAQ) */}
          <section>
            <div style={{ marginBottom: "18px" }}>
              <h2
                style={{
                  margin: "0 0 6px",
                  fontSize: "1.55rem",
                  fontWeight: 800,
                  color: "var(--fg, #f5efe6)",
                }}
              >
                Pertanyaan yang sering muncul
              </h2>
              <p style={{ margin: 0, fontSize: "0.92rem", color: "var(--fg-muted, #a3978c)" }}>
                Ketuk pertanyaan untuk lihat jawabannya.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              {masterData.faqGroups.map((group) => (
                <div key={group.id}>
                  <h3
                    style={{
                      margin: "0 0 10px",
                      fontSize: "1rem",
                      fontWeight: 800,
                      color: "var(--cv-orange, #ff6b1a)",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {group.categoryTitle}
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {group.items.map((item, qIdx) => {
                      const key = `${group.id}-${qIdx}`;
                      const isOpenFaq = openFaqKey === key;
                      return (
                        <div
                          key={key}
                          style={{
                            borderRadius: "14px",
                            background: "var(--surface, rgba(24, 20, 18, 0.72))",
                            border: isOpenFaq
                              ? "1px solid rgba(255, 107, 26, 0.45)"
                              : "1px solid var(--border, rgba(245, 239, 230, 0.12))",
                            overflow: "hidden",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqKey(isOpenFaq ? null : key)}
                            style={{
                              width: "100%",
                              textAlign: "left",
                              padding: "14px 18px",
                              background: "none",
                              border: "none",
                              color: "var(--fg, #f5efe6)",
                              fontWeight: 700,
                              fontSize: "0.94rem",
                              cursor: "pointer",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "12px",
                            }}
                          >
                            <span>{item.question}</span>
                            <i
                              className={`bx ${isOpenFaq ? "bx-minus" : "bx-plus"}`}
                              style={{ color: "var(--cv-orange, #ff6b1a)", fontSize: "1.2rem", flexShrink: 0 }}
                            />
                          </button>
                          {isOpenFaq && (
                            <div
                              style={{
                                padding: "0 18px 16px",
                                fontSize: "0.88rem",
                                color: "var(--fg-muted, #cfc6bc)",
                                lineHeight: 1.6,
                              }}
                            >
                              {item.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* ─── MODAL FORM PENDAFTARAN DINAMIS ─── */}
      {activeRecruitment && (
        <div className={styles.modalOverlay} onClick={handleCloseModal}>
          <div
            className={`${styles.modalContent} ${styles.modalContentWide}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={styles.closeBtn}
              onClick={handleCloseModal}
              aria-label="Tutup modal"
            >
              <i className="bx bx-x" />
            </button>

            {/* Modal Header */}
            <div className={styles.modalHeader}>
              <div
                className={styles.modalIconCircle}
                style={{
                  background:
                    ROLES_INFO[activeRecruitment.role_id]?.iconBg || "rgba(235, 116, 37, 0.12)",
                  color:
                    ROLES_INFO[activeRecruitment.role_id]?.color || "#eb7425",
                }}
              >
                <i className={`bx ${ROLES_INFO[activeRecruitment.role_id]?.icon || "bx-edit"}`} />
              </div>
              <div>
                <h2 className={styles.modalTitle}>
                  Formulir {activeRecruitment.title}
                </h2>
                <p className={styles.modalSub}>
                  Lengkapi data formulir di bawah ini dengan jujur dan benar.
                </p>
              </div>
            </div>

            {/* Modal Body */}
            {loadingQuestions ? (
              <div style={{ padding: "3rem 1rem", textAlign: "center", color: "var(--cv-orange, #ff6b1a)" }}>
                <i className="bx bx-loader-alt bx-spin" style={{ fontSize: "2.4rem" }} />
                <p style={{ marginTop: "12px", fontSize: "0.95rem" }}>Memuat pertanyaan formulir...</p>
              </div>
            ) : loadError ? (
              <div style={{ padding: "2rem", textAlign: "center" }}>
                <div className={styles.errorBox}>
                  <i className="bx bx-error-circle" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  className={styles.submitBtn}
                  style={{ marginTop: "16px" }}
                  onClick={handleCloseModal}
                >
                  Tutup
                </button>
              </div>
            ) : (
              <DynamicRecruitmentForm
                recruitment={activeRecruitment}
                questions={activeQuestions}
                initialDivision={initialDivisionForForm}
                onCancel={handleCloseModal}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
