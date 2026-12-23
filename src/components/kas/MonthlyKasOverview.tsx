"use client";

import { useMemo, useState } from "react";
import { getCurrentJakartaMonthYear } from "@/lib/kasShared";

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];
const MONTH_FULL = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function formatRupiah(amount: number) {
  return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

function formatCompact(amount: number) {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}jt`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}rb`;
  return String(amount);
}

interface MonthlyKasOverviewProps {
  tahun: number;
  matrixData: any;
}

export default function MonthlyKasOverview({ tahun, matrixData }: MonthlyKasOverviewProps) {
  const jakarta = getCurrentJakartaMonthYear();
  const defaultMonth = jakarta.tahun === tahun ? jakarta.bulan : 12;
  const [selectedMonth, setSelectedMonth] = useState<number>(defaultMonth);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const monthlyStats = useMemo(() => {
    const monthlyTotalsObj = matrixData?.monthlyTotals || {};
    const monthlyPaidObj = matrixData?.monthlyPaidCounts || {};
    const pengeluaranList: any[] = matrixData?.pengeluaranList || [];
    const pemasukanList: any[] = matrixData?.pemasukanList || [];
    const matrixRows: any[] = matrixData?.matrixRows || [];

    const totalPengeluaranYear = Number(matrixData?.totalPengeluaran ?? 0);
    const totalIuranYear = Number(matrixData?.grandTotalPemasukan ?? 0);
    const totalEksYear = Number(matrixData?.totalPemasukanEksternal ?? 0);
    const allTimeSaldo = Number(
      matrixData?.allTimeSaldo ?? (totalIuranYear + totalEksYear - totalPengeluaranYear)
    );
    const openingBalanceBeforeYear =
      allTimeSaldo - (totalIuranYear + totalEksYear - totalPengeluaranYear);

    const rows = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      const iuranMasuk = Number(monthlyTotalsObj[m] ?? monthlyTotalsObj[String(m)] ?? 0);

      const eksMasuk = pemasukanList
        .filter((p) => {
          const d = p?.tanggal ? new Date(p.tanggal) : null;
          return d && !isNaN(d.getTime()) && d.getMonth() + 1 === m;
        })
        .reduce((sum, p) => sum + (Number(p.nominal) || 0), 0);

      const pengeluaran = pengeluaranList
        .filter((p) => {
          const d = p?.tanggal ? new Date(p.tanggal) : null;
          return d && !isNaN(d.getTime()) && d.getMonth() + 1 === m;
        })
        .reduce((sum, p) => sum + (Number(p.nominal) || 0), 0);

      const totalMasuk = iuranMasuk + eksMasuk;

      const regularRows = matrixRows.filter((r) => !r.isAdminRole);
      let lunasCount = 0;
      let belumCount = 0;
      let nonaktifCount = 0;

      if (regularRows.length > 0) {
        for (const r of regularRows) {
          const cell = r.months?.[m] ?? r.months?.[String(m)];
          const isPaid =
            cell === true ||
            cell === "diverifikasi" ||
            cell === "lunas" ||
            (typeof cell === "object" && cell !== null && cell.status === "diverifikasi");
          const isNotJoined =
            cell === "not_joined" ||
            cell === "nonaktif" ||
            (typeof cell === "object" &&
              cell !== null &&
              (cell.status === "not_joined" || cell.status === "nonaktif")) ||
            r.isAlreadyJoined === false ||
            (typeof r.bulanMulai === "number" && m < r.bulanMulai && !isPaid);

          if (isPaid) {
            lunasCount += 1;
          } else if (isNotJoined) {
            nonaktifCount += 1;
          } else {
            belumCount += 1;
          }
        }
      } else {
        lunasCount = Number(monthlyPaidObj[m] ?? monthlyPaidObj[String(m)] ?? 0);
        belumCount = Math.max(0, Number(matrixData?.totalAnggota ?? 0) - lunasCount);
      }

      return {
        bulan: m,
        label: MONTH_SHORT[idx],
        fullLabel: MONTH_FULL[idx],
        pemasukan: totalMasuk,
        iuranMasuk,
        eksMasuk,
        pengeluaran,
        lunasCount,
        belumCount,
        nonaktifCount,
        saldoAkumulasi: 0,
      };
    });

    let runningSaldo = openingBalanceBeforeYear;
    for (const r of rows) {
      runningSaldo += r.pemasukan - r.pengeluaran;
      r.saldoAkumulasi = runningSaldo;
    }

    const maxBarValue = Math.max(
      1,
      ...rows.map((r) => Math.max(r.pemasukan, r.pengeluaran))
    );

    return { rows, maxBarValue };
  }, [matrixData]);

  const activeStat =
    monthlyStats.rows.find((r) => r.bulan === selectedMonth) || monthlyStats.rows[0];
  const activeTooltipStat = hoveredMonth
    ? monthlyStats.rows.find((r) => r.bulan === hoveredMonth)
    : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 20 }}>
      {/* Month Selector */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border-gold, rgba(229, 120, 48, 0.35))",
          borderRadius: 16,
          padding: "14px 16px",
          color: "var(--fg)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "var(--gold)", display: "flex", alignItems: "center", gap: 6 }}>
            <i className="bx bx-calendar-check" />
            Ringkasan Bulanan: {activeStat.fullLabel} {tahun}
          </div>
          <span style={{ fontSize: "0.73rem", color: "var(--fg-muted)", fontWeight: 600 }}>
            Hanya transaksi terverifikasi · Saldo akumulasi s/d {activeStat.label} {tahun}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            gap: 6,
            overflowX: "auto",
            paddingBottom: 4,
            scrollbarWidth: "none",
          }}
        >
          {monthlyStats.rows.map((m) => {
            const isSel = m.bulan === selectedMonth;
            return (
              <button
                key={m.bulan}
                type="button"
                onClick={() => setSelectedMonth(m.bulan)}
                style={{
                  flex: "0 0 auto",
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: isSel ? "1px solid #c2410c" : "1px solid var(--border)",
                  background: isSel ? "linear-gradient(135deg, #ea580c, #dc2626)" : "var(--bg)",
                  color: isSel ? "#ffffff" : "var(--fg)",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  minHeight: 34,
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* 4 Summary Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: 12,
            marginTop: 14,
          }}
        >
          <div style={{ background: "color-mix(in srgb, #10b981 9%, var(--surface))", borderRadius: 12, padding: "14px 16px", border: "1px solid rgba(16, 185, 129, 0.35)" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#10b981", textTransform: "uppercase" }}>
              Pemasukan {activeStat.label}
            </div>
            <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--fg)", marginTop: 4 }}>
              {formatRupiah(activeStat.pemasukan)}
            </div>
            <div style={{ fontSize: "0.7rem", color: "var(--fg-muted)", marginTop: 2 }}>
              Iuran: {formatRupiah(activeStat.iuranMasuk)}
            </div>
          </div>

          <div style={{ background: "color-mix(in srgb, #ef4444 9%, var(--surface))", borderRadius: 12, padding: "14px 16px", border: "1px solid rgba(239, 68, 68, 0.35)" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#f87171", textTransform: "uppercase" }}>
              Pengeluaran {activeStat.label}
            </div>
            <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--fg)", marginTop: 4 }}>
              {formatRupiah(activeStat.pengeluaran)}
            </div>
            <div style={{ fontSize: "0.7rem", color: "var(--fg-muted)", marginTop: 2 }}>
              Belanja kas terdata
            </div>
          </div>

          <div style={{ background: "color-mix(in srgb, #ea580c 10%, var(--surface))", borderRadius: 12, padding: "14px 16px", border: "1px solid rgba(234, 88, 12, 0.4)" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--gold)", textTransform: "uppercase" }}>
              Saldo s/d {activeStat.label}
            </div>
            <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "var(--fg)", marginTop: 4 }}>
              {formatRupiah(activeStat.saldoAkumulasi)}
            </div>
            <div style={{ fontSize: "0.7rem", color: "var(--fg-muted)", marginTop: 2 }}>
              Akumulasi sampai bulan ini
            </div>
          </div>

          <div style={{ background: "var(--bg)", borderRadius: 12, padding: "14px 16px", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "var(--gold)", textTransform: "uppercase" }}>
              Lunas vs Belum ({activeStat.label})
            </div>
            <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--fg)", marginTop: 4 }}>
              <span style={{ color: "#10b981" }}>{activeStat.lunasCount}</span>
              {" / "}
              <span style={{ color: "#f87171" }}>{activeStat.belumCount}</span>
            </div>
            <div style={{ fontSize: "0.7rem", color: "var(--fg-muted)", marginTop: 2 }}>
              Lunas vs Belum · Nonaktif/Belum gabung: <strong>{activeStat.nonaktifCount}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Bar Chart: Pemasukan vs Pengeluaran per Bulan */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border-gold, rgba(229, 120, 48, 0.35))",
          borderRadius: 16,
          padding: "16px 18px",
          color: "var(--fg)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: "0.92rem", color: "var(--gold)", display: "flex", alignItems: "center", gap: 6 }}>
              <i className="bx bx-bar-chart-alt-2" />
              Grafik Pemasukan vs Pengeluaran ({tahun})
            </div>
            {activeTooltipStat && (
              <div style={{ fontSize: "0.75rem", color: "var(--fg-muted)", marginTop: 2 }}>
                <strong style={{ color: "var(--fg)" }}>{activeTooltipStat.fullLabel} {tahun}:</strong>{" "}
                <span style={{ color: "#10b981", fontWeight: 700 }}>
                  Masuk {formatRupiah(activeTooltipStat.pemasukan)}
                </span>{" "}
                ·{" "}
                <span style={{ color: "#f97316", fontWeight: 700 }}>
                  Keluar {formatRupiah(activeTooltipStat.pengeluaran)}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: "0.76rem", fontWeight: 700 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#10b981" }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "#10b981", display: "inline-block" }} />
              Pemasukan
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "#f97316" }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: "linear-gradient(180deg, #ea580c, #dc2626)", display: "inline-block" }} />
              Pengeluaran
            </span>
          </div>
        </div>

        <div style={{ overflowX: "auto", paddingBottom: 4 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(12, minmax(38px, 1fr))",
              gap: 8,
              alignItems: "end",
              height: 185,
              paddingTop: 22,
              minWidth: 490,
              borderBottom: "1.5px solid var(--border)",
            }}
          >
            {monthlyStats.rows.map((r) => {
              const incPct = Math.max(r.pemasukan > 0 ? 4 : 0, Math.round((r.pemasukan / monthlyStats.maxBarValue) * 100));
              const expPct = Math.max(r.pengeluaran > 0 ? 4 : 0, Math.round((r.pengeluaran / monthlyStats.maxBarValue) * 100));
              const isSelected = r.bulan === selectedMonth;
              return (
                <button
                  key={r.bulan}
                  type="button"
                  onClick={() => setSelectedMonth(r.bulan)}
                  onMouseEnter={() => setHoveredMonth(r.bulan)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  title={`${r.fullLabel} ${tahun}\nPemasukan: ${formatRupiah(r.pemasukan)}\nPengeluaran: ${formatRupiah(r.pengeluaran)}`}
                  style={{
                    background: isSelected ? "color-mix(in srgb, var(--cv-orange, #ea580c) 14%, transparent)" : "transparent",
                    border: "none",
                    borderRadius: "8px 8px 0 0",
                    padding: "4px 2px 6px",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "flex-end",
                    alignItems: "center",
                    cursor: "pointer",
                    gap: 4,
                  }}
                >
                  <div style={{ fontSize: "0.62rem", color: "var(--fg-muted)", fontWeight: 700, minHeight: 14 }}>
                    {Math.max(r.pemasukan, r.pengeluaran) > 0
                      ? formatCompact(Math.max(r.pemasukan, r.pengeluaran))
                      : ""}
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 120, width: "100%", justifyContent: "center" }}>
                    <div
                      style={{
                        width: 11,
                        height: `${incPct}%`,
                        background: "#10b981",
                        borderRadius: "4px 4px 0 0",
                        transition: "height 0.25s ease",
                      }}
                    />
                    <div
                      style={{
                        width: 11,
                        height: `${expPct}%`,
                        background: "linear-gradient(180deg, #ea580c, #dc2626)",
                        borderRadius: "4px 4px 0 0",
                        transition: "height 0.25s ease",
                      }}
                    />
                  </div>
                  <span style={{ fontSize: "0.72rem", fontWeight: isSelected ? 800 : 600, color: isSelected ? "var(--gold)" : "var(--fg-muted)" }}>
                    {r.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
