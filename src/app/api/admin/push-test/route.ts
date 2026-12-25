import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromReq } from "@/lib/auth";
import { query } from "@/lib/mysql";
import {
  ensurePushSubscriptionsTable,
  isWebPushConfigured,
  sendPushNotification,
} from "@/lib/webPush";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json(
      { status: false, message: "Akses ditolak. Khusus admin." },
      { status: 401 }
    );
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      {
        status: false,
        message: "Kunci VAPID belum diatur di environment variable Hostinger.",
      },
      { status: 500 }
    );
  }

  try {
    await ensurePushSubscriptionsTable();
    const body = await req.json();
    const endpoint = String(body?.endpoint || "").trim();

    if (!endpoint) {
      return NextResponse.json(
        { status: false, message: "Endpoint perangkat admin wajib dikirim." },
        { status: 400 }
      );
    }

    // Hanya kirim ke perangkat admin yang sedang dipakai
    const rows = await query<any[]>(
      "SELECT id, endpoint, p256dh, auth FROM `push_subscriptions` WHERE `endpoint` = ? LIMIT 1",
      [endpoint]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { status: false, message: "Perangkat ini belum terdaftar untuk notifikasi push." },
        { status: 404 }
      );
    }

    const result = await sendPushNotification(rows[0], {
      title: "Kas Cavallery",
      body: "Waktunya bayar kas bulan ini! (Tes Admin)",
      icon: "/images/cava-logo-round.png",
      badge: "/images/cava-logo-round.png",
      url: "/cavallery-kas",
      tag: "kas-cavallery-test",
    });

    if (!result.ok) {
      return NextResponse.json(
        { status: false, message: result.error || "Gagal mengirim notifikasi tes." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: true,
      message: "Notifikasi tes berhasil dikirim ke perangkat ini!",
    });
  } catch (err: any) {
    console.error("[POST /api/admin/push-test] error:", err?.message);
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal memproses tes notifikasi." },
      { status: 500 }
    );
  }
}
