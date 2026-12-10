import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromReq } from "@/lib/auth";
import {
  ALL_GAMES_META,
  getGameBanners,
  getGamePlayCounts,
  upsertGameBanner,
  deleteGameBanner,
} from "@/lib/gamesDb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const [banners, playCounts] = await Promise.all([
      getGameBanners(),
      getGamePlayCounts(),
    ]);

    const list = ALL_GAMES_META.map((g) => ({
      slug: g.slug,
      title: g.title,
      category: g.category,
      defaultBanner: g.defaultBanner,
      bannerUrl: banners[g.slug] || g.defaultBanner,
      isCustom: (banners[g.slug] || g.defaultBanner) !== g.defaultBanner,
      playCount: playCounts[g.slug] || 0,
    }));

    return NextResponse.json({ success: true, data: list });
  } catch (error: any) {
    console.error("GET /api/admin/game-banners error:", error);
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const slug = String(body.slug || "").trim();
    const bannerUrl = String(body.bannerUrl || "").trim();

    if (!ALL_GAMES_META.some((g) => g.slug === slug)) {
      return NextResponse.json({ success: false, message: "Slug game tidak valid" }, { status: 400 });
    }

    if (!bannerUrl) {
      await deleteGameBanner(slug);
      return NextResponse.json({ success: true, message: "Banner dikembalikan ke default" });
    }

    await upsertGameBanner(slug, bannerUrl, admin.nama || admin.username || "Admin");
    return NextResponse.json({ success: true, message: "Banner game berhasil disimpan!" });
  } catch (error: any) {
    console.error("PUT /api/admin/game-banners error:", error);
    return NextResponse.json({ success: false, message: error?.message }, { status: 500 });
  }
}
