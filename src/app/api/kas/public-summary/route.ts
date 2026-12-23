import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { getYearlyKasMatrix } from "@/lib/kasMatrix";
import {
  getCurrentJakartaMonthYear,
  ensureKasPerformanceIndexes,
} from "@/lib/kasConfig";

// ISR hanya untuk ringkasan publik agregat (tanpa data pribadi anggota/admin)
export const revalidate = 60;

const getCachedPublicSummary = unstable_cache(
  async (tahun: number) => {
    await ensureKasPerformanceIndexes();
    const data = await getYearlyKasMatrix(tahun);
    return {
      tahun: data.tahun,
      totalAnggota: data.totalAnggota,
      monthlyTotals: data.monthlyTotals,
      monthlyPaidCounts: data.monthlyPaidCounts,
      grandTotalPemasukan: data.grandTotalPemasukan,
      totalPengeluaran: data.totalPengeluaranKas ?? 0,
      totalPemasukanEksternal: data.totalPemasukanEksternal ?? 0,
      allTimeIuranKas: data.allTimeIuranKas ?? data.allTimePemasukan ?? 0,
      allTimePemasukanEksternal: data.allTimePemasukanEksternal ?? 0,
      allTimePemasukan: data.allTimePemasukan ?? data.grandTotalPemasukan ?? 0,
      allTimePengeluaran: data.allTimePengeluaran ?? 0,
      allTimeSaldo: data.allTimeSaldo ?? 0,
      cachedAt: new Date().toISOString(),
    };
  },
  ["kas-public-summary"],
  {
    revalidate: 60,
    tags: ["kas-public-summary"],
  }
);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const jakarta = getCurrentJakartaMonthYear();
    const tahunParam = parseInt(searchParams.get("tahun") || String(jakarta.tahun), 10);
    const tahun = !isNaN(tahunParam) && tahunParam >= 2020 && tahunParam <= 2035 ? tahunParam : jakarta.tahun;

    const summary = await getCachedPublicSummary(tahun);
    return NextResponse.json(
      { status: true, defaultMonth: jakarta.bulan, defaultYear: jakarta.tahun, data: summary },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (err: any) {
    console.error("[GET /api/kas/public-summary] error:", err?.message);
    return NextResponse.json({ status: false, message: "Gagal memuat ringkasan kas" }, { status: 500 });
  }
}
