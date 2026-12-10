import { NextRequest, NextResponse } from "next/server";
import { getAllRecruitments } from "@/lib/dynamicRecruitment";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const includeClosed = req.nextUrl.searchParams.get("include_closed") === "1";
    const recruitments = await getAllRecruitments(!includeClosed);

    // Ensure date-windowed recruitments reflect accurate open/closed status
    const today = new Date().toISOString().slice(0, 10);
    const normalized = recruitments.map((r) => {
      const withinStart = !r.start_date || String(r.start_date).slice(0, 10) <= today;
      const withinEnd = !r.end_date || String(r.end_date).slice(0, 10) >= today;
      return {
        ...r,
        is_active: Boolean(r.is_active) && withinStart && withinEnd,
      };
    });

    return NextResponse.json({
      success: true,
      data: normalized,
    });
  } catch (error: any) {
    console.error("[API recruitment/active] Error:", error);
    return NextResponse.json(
      { success: false, message: error?.message || "Gagal memuat rekrutmen aktif.", data: [] },
      { status: 500 }
    );
  }
}
