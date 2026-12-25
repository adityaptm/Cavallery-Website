import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import {
  ensurePushSubscriptionsTable,
  isWebPushConfigured,
  sendPushNotification,
} from "@/lib/webPush";

export const dynamic = "force-dynamic";

function isAuthorizedCron(req: NextRequest): boolean {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret) return false;
  const authHeader = req.headers.get("authorization") || "";
  const customHeader = req.headers.get("x-cron-secret") || "";
  return authHeader === `Bearer ${secret}` || customHeader === secret;
}

export async function POST(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json(
      { status: false, message: "Unauthorized: CRON_SECRET tidak valid atau belum dikonfigurasi." },
      { status: 401 }
    );
  }

  if (!isWebPushConfigured()) {
    return NextResponse.json(
      {
        status: false,
        message: "Konfigurasi VAPID belum lengkap. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, dan VAPID_SUBJECT di environment variable.",
      },
      { status: 500 }
    );
  }

  try {
    await ensurePushSubscriptionsTable();

    const subscriptions =
      (await query<any[]>(
        "SELECT id, endpoint, p256dh, auth FROM `push_subscriptions`"
      )) || [];

    if (subscriptions.length === 0) {
      return NextResponse.json({
        status: true,
        total: 0,
        sent: 0,
        expiredRemoved: 0,
        failed: 0,
        message: "Belum ada perangkat yang mengaktifkan notifikasi push.",
      });
    }

    const payload = {
      title: "Kas Cavallery",
      body: "Waktunya bayar kas bulan ini!",
      icon: "/images/cava-logo-round.png",
      badge: "/images/cava-logo-round.png",
      url: "/cavallery-kas",
      tag: "kas-cavallery-reminder",
    };

    let sent = 0;
    let expiredRemoved = 0;
    let failed = 0;

    for (const sub of subscriptions) {
      const result = await sendPushNotification(sub, payload);
      if (result.ok) {
        sent += 1;
      } else if (result.expired) {
        expiredRemoved += 1;
      } else {
        failed += 1;
      }
    }

    return NextResponse.json({
      status: true,
      total: subscriptions.length,
      sent,
      expiredRemoved,
      failed,
      message: `Pengingat web push selesai diproses (${sent} terkirim, ${expiredRemoved} kedaluwarsa dihapus, ${failed} gagal).`,
    });
  } catch (err: any) {
    console.error("[CRON kas-reminder] Web Push error:", err?.message);
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal menjalankan cron web push." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
