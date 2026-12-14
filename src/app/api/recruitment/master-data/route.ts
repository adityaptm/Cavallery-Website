import { NextResponse } from "next/server";
import { getJoinPageMasterData, DEFAULT_JOIN_PAGE_MASTER_DATA } from "@/lib/joinPageMasterData";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const data = await getJoinPageMasterData();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("[API recruitment/master-data GET] Error:", error);
    return NextResponse.json({ success: true, data: DEFAULT_JOIN_PAGE_MASTER_DATA });
  }
}
