import { NextRequest, NextResponse } from "next/server";
import { recordGamePlay, ALL_GAMES_META } from "@/lib/gamesDb";

export const dynamic = "force-dynamic";

const VALID_SLUGS = new Set<string>(ALL_GAMES_META.map((g) => g.slug));

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid body" }, { status: 400 });
    }

    const slug = String(body.game_slug || "").trim();
    if (!slug || !VALID_SLUGS.has(slug)) {
      return NextResponse.json({ success: false, error: "Game slug tidak valid" }, { status: 400 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "";
    const ua = req.headers.get("user-agent") || "";

    const res = await recordGamePlay({
      game_slug: slug,
      player_name: body.player_name ? String(body.player_name).trim() : "Tamu",
      device_id: body.device_id ? String(body.device_id).trim() : "",
      ip_address: ip,
      user_agent: ua,
    });

    return NextResponse.json({
      success: true,
      id: res.id || null,
    });
  } catch (error: any) {
    console.error("POST /api/games/play error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Gagal mencatat sesi bermain" },
      { status: 500 }
    );
  }
}
