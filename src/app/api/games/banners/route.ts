import { NextResponse } from "next/server";
import { getGameBanners } from "@/lib/gamesDb";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const banners = await getGameBanners();
    return NextResponse.json({ success: true, data: banners });
  } catch (error: any) {
    console.error("GET /api/games/banners error:", error);
    return NextResponse.json({ success: false, data: {} }, { status: 500 });
  }
}
