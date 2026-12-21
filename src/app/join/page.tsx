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

  // Accordion state per section: first item open by default; single-open unless "Buka semua" is used
  const [openReqIds, setOpenReqIds] = useState<string[]>(["admin"]);
  const [reqMultiOpen, setReqMultiOpen] = useState(false);

  const [openDivIds, setOpenDivIds] = useState<string[]>(
    DEFAULT_JOIN_PAGE_MASTER_DATA.divisions[0]?.id ? [DEFAULT_JOIN_PAGE_MASTER_DATA.divisions[0].id] : []
  );
  const [divMultiOpen, setDivMultiOpen] = useState(false);

  const [openStepNums, setOpenStepNums] = useState<number[]>(
    DEFAULT_JOIN_PAGE_MASTER_DATA.selectionSteps[0]?.stepNumber
      ? [DEFAULT_JOIN_PAGE_MASTER_DATA.selectionSteps[0].stepNumber]
      : [1]
  );
  const [stepMultiOpen, setStepMultiOpen] = useState(false);

  const firstFaqKey = DEFAULT_JOIN_PAGE_MASTER_DATA.faqGroups[0]
    ? `${DEFAULT_JOIN_PAGE_MASTER_DATA.faqGroups[0].id}-0`
    : "";
  const [openFaqKeys, setOpenFaqKeys] = useState<string[]>(firstFaqKey ? [firstFaqKey] : []);
  const [faqMultiOpen, setFaqMultiOpen] = useState(false);
  const [faqQuery, setFaqQuery] = useState("");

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

                  <h3 className={styles.roleTitle}>
                    {roleKey === "admin" && masterData.adminTitle?.trim()
                      ? masterData.adminTitle
                      : rec.title}
                  </h3>
                  <p className={styles.roleDesc}>
                    {roleKey === "admin"
                      ? "Pendaftaran resmi pengurus/admin Cavallery: lapangan & event, humas, desain, media & konten, esports, web & IT, atau usulanmu sendiri."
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
        <div className={styles.sectionsStack}>
          {/* 1. SYARAT PENDAFTARAN (3 DROPDOWN, CHECKLIST) */}
          {(() => {
            const reqGroups = [
              {
                id: "admin",
                title: "Admin Cavallery",
                subtitle: "Pengurus aktif divisi fanbase & eSports",
                icon: "bx bx-shield-quarter",
                items:
                  masterData.adminRequirements && masterData.adminRequirements.length > 0
                    ? masterData.adminRequirements
                    : masterData.requirements,
              },
              {
                id: "member",
                title: "Member Cavallery",
                subtitle: "Anggota resmi komunitas se-Indonesia",
                icon: "bx bx-user-pin",
                items: masterData.memberRequirements || [],
              },
              {
                id: "volunteer",
                title: "Volunteer Cavallery",
                subtitle: "Relawan proyek & kegiatan event",
                icon: "bx bx-donate-heart",
                items: masterData.volunteerRequirements || [],
              },
            ].filter((g) => g.items.length > 0);

            const allReqOpen = reqGroups.length > 0 && reqGroups.every((g) => openReqIds.includes(g.id));

            const toggleAllReq = () => {
              if (allReqOpen) {
                setOpenReqIds([]);
                setReqMultiOpen(false);
              } else {
                setOpenReqIds(reqGroups.map((g) => g.id));
                setReqMultiOpen(true);
              }
            };

            const toggleReq = (id: string) => {
              const isOpen = openReqIds.includes(id);
              if (reqMultiOpen) {
                setOpenReqIds(isOpen ? openReqIds.filter((x) => x !== id) : [...openReqIds, id]);
              } else {
                setOpenReqIds(isOpen ? [] : [id]);
              }
            };

            return (
              <section className={styles.accordionSection} aria-labelledby="heading-syarat">
                <div className={styles.sectionHeaderRow}>
                  <div>
                    <h2 id="heading-syarat" className={styles.sectionTitle}>
                      <i className="bx bx-check-shield" style={{ color: "var(--cv-orange, #ff6b1a)" }} />
                      Syarat Pendaftaran
                    </h2>
                    <p className={styles.sectionSub}>
                      Ketuk kategori peran untuk melihat daftar persyaratannya.
                    </p>
                  </div>
                  <button type="button" className={styles.toggleAllBtn} onClick={toggleAllReq}>
                    <i className={`bx ${allReqOpen ? "bx-collapse-vertical" : "bx-expand-vertical"}`} />
                    {allReqOpen ? "Tutup semua" : "Buka semua"}
                  </button>
                </div>

                <div className={styles.accordionList}>
                  {reqGroups.map((grp) => {
                    const isOpen = openReqIds.includes(grp.id);
                    const triggerId = `req-trigger-${grp.id}`;
                    const panelId = `req-panel-${grp.id}`;
                    return (
                      <div
                        key={grp.id}
                        className={`${styles.accordionItem} ${isOpen ? styles.accordionItemOpen : ""}`}
                      >
                        <button
                          id={triggerId}
                          type="button"
                          className={styles.accordionTrigger}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleReq(grp.id)}
                        >
                          <div className={styles.accordionTitleWrap}>
                            <div className={styles.accordionTitleRow}>
                              <i className={grp.icon} style={{ color: "var(--cv-orange, #ff6b1a)" }} />
                              <span>{grp.title}</span>
                              <span className={styles.countPill}>{grp.items.length} syarat</span>
                            </div>
                            <div className={styles.accordionMeta}>{grp.subtitle}</div>
                          </div>
                          <span className={styles.accordionIcon} aria-hidden="true">
                            <i className={`bx ${isOpen ? "bx-minus" : "bx-plus"}`} />
                          </span>
                        </button>
                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={triggerId}
                          className={`${styles.accordionPanel} ${isOpen ? styles.accordionPanelOpen : ""}`}
                        >
                          <div className={styles.accordionPanelInner}>
                            <div className={styles.accordionBody}>
                              <ul className={styles.checklist}>
                                {grp.items.map((req, idx) => (
                                  <li key={idx} className={styles.checklistItem}>
                                    <span className={styles.checkIcon} aria-hidden="true">
                                      <i className="bx bx-check" />
                                    </span>
                                    <span>{req}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {/* 2. PILIH DIVISI (6 DROPDOWN) */}
          {(() => {
            const divs = masterData.divisions;
            const allDivOpen = divs.length > 0 && divs.every((d) => openDivIds.includes(d.id));
            const adminOpen = recruitments.some((r) => r.role_id === "admin" && Boolean(r.is_active));

            const toggleAllDiv = () => {
              if (allDivOpen) {
                setOpenDivIds([]);
                setDivMultiOpen(false);
              } else {
                setOpenDivIds(divs.map((d) => d.id));
                setDivMultiOpen(true);
              }
            };

            const toggleDiv = (id: string) => {
              const isOpen = openDivIds.includes(id);
              if (divMultiOpen) {
                setOpenDivIds(isOpen ? openDivIds.filter((x) => x !== id) : [...openDivIds, id]);
              } else {
                setOpenDivIds(isOpen ? [] : [id]);
              }
            };

            return (
              <section className={styles.accordionSection} aria-labelledby="heading-divisi">
                <div className={styles.sectionHeaderRow}>
                  <div>
                    <h2 id="heading-divisi" className={styles.sectionTitle}>
                      <i className="fa-solid fa-chess-knight" style={{ color: "var(--cv-orange, #ff6b1a)" }} />
                      Pilih Divisi
                    </h2>
                    <p className={styles.sectionSub}>
                      Ketuk divisi untuk melihat sub-divisi dan deskripsi tugasnya.
                    </p>
                  </div>
                  <button type="button" className={styles.toggleAllBtn} onClick={toggleAllDiv}>
                    <i className={`bx ${allDivOpen ? "bx-collapse-vertical" : "bx-expand-vertical"}`} />
                    {allDivOpen ? "Tutup semua" : "Buka semua"}
                  </button>
                </div>

                <div className={styles.accordionList}>
                  {divs.map((div) => {
                    const isOpen = openDivIds.includes(div.id);
                    const isCustom = div.id === "usulan-sendiri";
                    const isJabodetabek = div.id === "lapangan-event";
                    const triggerId = `div-trigger-${div.id}`;
                    const panelId = `div-panel-${div.id}`;

                    return (
                      <div
                        key={div.id}
                        className={`${styles.accordionItem} ${isOpen ? styles.accordionItemOpen : ""} ${isCustom ? styles.accordionItemDashed : ""}`}
                      >
                        <button
                          id={triggerId}
                          type="button"
                          className={styles.accordionTrigger}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleDiv(div.id)}
                        >
                          <div className={styles.accordionTitleWrap}>
                            <div className={styles.accordionTitleRow}>
                              <span>{div.name}</span>
                              <span className={styles.countPill}>
                                {div.subDivisions.length} sub-divisi
                              </span>
                              {isJabodetabek && (
                                <span className={styles.jabodetabekBadge}>Khusus Jabodetabek</span>
                              )}
                            </div>
                            <div className={styles.accordionMeta}>{div.summary}</div>
                          </div>
                          <span className={styles.accordionIcon} aria-hidden="true">
                            <i className={`bx ${isOpen ? "bx-minus" : "bx-plus"}`} />
                          </span>
                        </button>

                        <div
                          id={panelId}
                          role="region"
                          aria-labelledby={triggerId}
                          className={`${styles.accordionPanel} ${isOpen ? styles.accordionPanelOpen : ""}`}
                        >
                          <div className={styles.accordionPanelInner}>
                            <div className={styles.accordionBody}>
                              <div className={styles.tagList}>
                                {div.subDivisions.map((sub, sIdx) => (
                                  <span key={sIdx} className={styles.subDivTag}>
                                    {sub}
                                  </span>
                                ))}
                              </div>
                              {div.tasks && <div>{div.tasks}</div>}
                              {div.whatWeLookFor && (
                                <div className={styles.userActionBox} style={{ marginTop: "10px" }}>
                                  <strong style={{ color: "var(--cv-orange, #ff6b1a)" }}>
                                    Yang kami lihat:
                                  </strong>{" "}
                                  {div.whatWeLookFor}
                                </div>
                              )}
                              {adminOpen && (
                                <button
                                  type="button"
                                  className={styles.divApplyBtn}
                                  onClick={() => handleOpenDivisionApply(div.name)}
                                >
                                  Daftar di sini <i className="bx bx-right-arrow-alt" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {/* 3. ALUR SELEKSI (6 DROPDOWN + TIMELINE VERTIKAL) */}
          {(() => {
            const steps = masterData.selectionSteps;
            const totalSteps = steps.length || 6;
            const allStepsOpen = steps.length > 0 && steps.every((s) => openStepNums.includes(s.stepNumber));

            const toggleAllSteps = () => {
              if (allStepsOpen) {
                setOpenStepNums([]);
                setStepMultiOpen(false);
              } else {
                setOpenStepNums(steps.map((s) => s.stepNumber));
                setStepMultiOpen(true);
              }
            };

            const toggleStep = (num: number) => {
              const isOpen = openStepNums.includes(num);
              if (stepMultiOpen) {
                setOpenStepNums(isOpen ? openStepNums.filter((x) => x !== num) : [...openStepNums, num]);
              } else {
                setOpenStepNums(isOpen ? [] : [num]);
              }
            };

            return (
              <section className={styles.accordionSection} aria-labelledby="heading-seleksi">
                <div className={styles.sectionHeaderRow}>
                  <div>
                    <h2 id="heading-seleksi" className={styles.sectionTitle}>
                      <i className="bx bx-git-branch" style={{ color: "var(--cv-orange, #ff6b1a)" }} />
                      Alur Seleksi
                    </h2>
                    <p className={styles.sectionSub}>
                      Enam tahap berurutan dari pendaftaran hingga orientasi tim.
                    </p>
                  </div>
                  <button type="button" className={styles.toggleAllBtn} onClick={toggleAllSteps}>
                    <i className={`bx ${allStepsOpen ? "bx-collapse-vertical" : "bx-expand-vertical"}`} />
                    {allStepsOpen ? "Tutup semua" : "Buka semua"}
                  </button>
                </div>

                <div className={styles.timelineList}>
                  {steps.map((st, idx) => {
                    const num = st.stepNumber || idx + 1;
                    const isOpen = openStepNums.includes(num);
                    const triggerId = `step-trigger-${num}`;
                    const panelId = `step-panel-${num}`;

                    return (
                      <div key={num} className={styles.timelineRow}>
                        <div
                          className={`${styles.timelineNode} ${isOpen ? styles.timelineNodeOpen : ""}`}
                          aria-hidden="true"
                        >
                          {num}
                        </div>
                        <div
                          className={`${styles.accordionItem} ${isOpen ? styles.accordionItemOpen : ""}`}
                        >
                          <button
                            id={triggerId}
                            type="button"
                            className={styles.accordionTrigger}
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggleStep(num)}
                          >
                            <div className={styles.accordionTitleWrap}>
                              <div className={styles.accordionTitleRow}>
                                <span>
                                  {num}. {st.title}
                                </span>
                                <span className={styles.platformBadge}>{st.platform}</span>
                              </div>
                              <div className={styles.accordionMeta}>
                                Tahap {num} dari {totalSteps}
                              </div>
                            </div>
                            <span className={styles.accordionIcon} aria-hidden="true">
                              <i className={`bx ${isOpen ? "bx-minus" : "bx-plus"}`} />
                            </span>
                          </button>

                          <div
                            id={panelId}
                            role="region"
                            aria-labelledby={triggerId}
                            className={`${styles.accordionPanel} ${isOpen ? styles.accordionPanelOpen : ""}`}
                          >
                            <div className={styles.accordionPanelInner}>
                              <div className={styles.accordionBody}>
                                <div className={styles.stepIndicator}>
                                  Tahap {num} dari {totalSteps} · {st.platform}
                                </div>
                                <div>{st.description}</div>
                                <div className={styles.userActionBox}>
                                  <strong style={{ color: "var(--cv-orange, #ff6b1a)" }}>
                                    Kamu:
                                  </strong>{" "}
                                  {st.userAction}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })()}

          {/* 4. FAQ (4 GRUP, LIVE SEARCH) */}
          {(() => {
            const q = faqQuery.trim().toLowerCase();
            const filteredGroups = masterData.faqGroups
              .map((group) => ({
                ...group,
                items: group.items
                  .map((item, qIdx) => ({ ...item, key: `${group.id}-${qIdx}` }))
                  .filter(
                    (item) =>
                      !q ||
                      item.question.toLowerCase().includes(q) ||
                      item.answer.toLowerCase().includes(q)
                  ),
              }))
              .filter((group) => group.items.length > 0);

            const visibleKeys = filteredGroups.flatMap((g) => g.items.map((i) => i.key));
            const allFaqOpen = visibleKeys.length > 0 && visibleKeys.every((k) => openFaqKeys.includes(k));

            const toggleAllFaq = () => {
              if (allFaqOpen) {
                setOpenFaqKeys([]);
                setFaqMultiOpen(false);
              } else {
                setOpenFaqKeys(visibleKeys);
                setFaqMultiOpen(true);
              }
            };

            const toggleFaq = (key: string) => {
              const isOpen = openFaqKeys.includes(key);
              if (faqMultiOpen) {
                setOpenFaqKeys(isOpen ? openFaqKeys.filter((x) => x !== key) : [...openFaqKeys, key]);
              } else {
                setOpenFaqKeys(isOpen ? [] : [key]);
              }
            };

            return (
              <section className={styles.accordionSection} aria-labelledby="heading-faq">
                <div className={styles.sectionHeaderRow}>
                  <div>
                    <h2 id="heading-faq" className={styles.sectionTitle}>
                      <i className="bx bx-help-circle" style={{ color: "var(--cv-orange, #ff6b1a)" }} />
                      Pertanyaan yang Sering Muncul (FAQ)
                    </h2>
                    <p className={styles.sectionSub}>
                      Ketuk pertanyaan untuk melihat jawabannya, atau cari kata kunci di bawah.
                    </p>
                  </div>
                  <button type="button" className={styles.toggleAllBtn} onClick={toggleAllFaq}>
                    <i className={`bx ${allFaqOpen ? "bx-collapse-vertical" : "bx-expand-vertical"}`} />
                    {allFaqOpen ? "Tutup semua" : "Buka semua"}
                  </button>
                </div>

                <div className={styles.faqSearchWrap}>
                  <i className={`bx bx-search ${styles.faqSearchIcon}`} aria-hidden="true" />
                  <input
                    type="search"
                    value={faqQuery}
                    onChange={(e) => setFaqQuery(e.target.value)}
                    placeholder="Cari pertanyaan FAQ (contoh: Jabodetabek, portofolio, Discord)..."
                    aria-label="Cari pertanyaan FAQ"
                    className={styles.faqSearchInput}
                  />
                  {faqQuery && (
                    <button
                      type="button"
                      className={styles.faqClearBtn}
                      onClick={() => setFaqQuery("")}
                      aria-label="Hapus pencarian FAQ"
                    >
                      <i className="bx bx-x" />
                    </button>
                  )}
                </div>

                {filteredGroups.length === 0 ? (
                  <div
                    style={{
                      padding: "24px 18px",
                      borderRadius: "14px",
                      border: "1px dashed var(--border, rgba(245,239,230,0.18))",
                      textAlign: "center",
                      color: "var(--fg-muted, #a3978c)",
                      fontSize: "0.92rem",
                    }}
                  >
                    Tidak ada pertanyaan yang cocok dengan &ldquo;{faqQuery}&rdquo;.
                  </div>
                ) : (
                  <div className={styles.faqGroupsWrap}>
                    {filteredGroups.map((group) => (
                      <div key={group.id}>
                        <h3 className={styles.faqGroupLabel}>{group.categoryTitle}</h3>
                        <div className={styles.accordionList}>
                          {group.items.map((item) => {
                            const isOpenFaq = openFaqKeys.includes(item.key);
                            const triggerId = `faq-trigger-${item.key}`;
                            const panelId = `faq-panel-${item.key}`;
                            return (
                              <div
                                key={item.key}
                                className={`${styles.accordionItem} ${isOpenFaq ? styles.accordionItemOpen : ""}`}
                              >
                                <button
                                  id={triggerId}
                                  type="button"
                                  className={styles.accordionTrigger}
                                  aria-expanded={isOpenFaq}
                                  aria-controls={panelId}
                                  onClick={() => toggleFaq(item.key)}
                                >
                                  <div className={styles.accordionTitleWrap}>
                                    <div className={styles.accordionTitleRow}>{item.question}</div>
                                  </div>
                                  <span className={styles.accordionIcon} aria-hidden="true">
                                    <i className={`bx ${isOpenFaq ? "bx-minus" : "bx-plus"}`} />
                                  </span>
                                </button>
                                <div
                                  id={panelId}
                                  role="region"
                                  aria-labelledby={triggerId}
                                  className={`${styles.accordionPanel} ${isOpenFaq ? styles.accordionPanelOpen : ""}`}
                                >
                                  <div className={styles.accordionPanelInner}>
                                    <div className={styles.accordionBody}>
                                      {item.answer || "Jawaban belum tersedia"}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}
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
                  Formulir{" "}
                  {activeRecruitment.role_id === "admin" && masterData.adminTitle?.trim()
                    ? masterData.adminTitle
                    : activeRecruitment.title}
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
                disabledRoles={masterData.disabledRoles || []}
                onCancel={handleCloseModal}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
