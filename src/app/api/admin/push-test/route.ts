import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromReq } from "@/lib/auth";
import { query } from "@/lib/mysql";
import {
  ensurePushSubscriptionsTable,
  isWebPushConfigured,
  sendPushNotification,
} from "@/lib/webPush";

export const dynamic = "force-dynamic";

function checkVapidKeyPair(): {
  hasPublic: boolean;
  hasPrivate: boolean;
  hasSubject: boolean;
  pairValid: boolean | null;
  serverPublicFingerprint: string | null;
  derivedPublicFingerprint: string | null;
  detail: string;
} {
  const pub = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "").trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subj = (process.env.VAPID_SUBJECT || "").trim();

  const fp = (s: string) => (s.length > 14 ? `${s.slice(0, 8)}...${s.slice(-6)}` : s);

  if (!pub || !priv) {
    return {
      hasPublic: Boolean(pub),
      hasPrivate: Boolean(priv),
      hasSubject: Boolean(subj),
      pairValid: false,
      serverPublicFingerprint: pub ? fp(pub) : null,
      derivedPublicFingerprint: null,
      detail: "Public key atau private key VAPID belum diatur di environment variable server.",
    };
  }

  try {
    const ecdh = crypto.createECDH("prime256v1");
    ecdh.setPrivateKey(Buffer.from(priv, "base64url"));
    const derivedPub = ecdh.getPublicKey().toString("base64url");
    const matches = derivedPub === pub;
    return {
      hasPublic: true,
      hasPrivate: true,
      hasSubject: Boolean(subj),
      pairValid: matches,
      serverPublicFingerprint: fp(pub),
      derivedPublicFingerprint: fp(derivedPub),
      detail: matches
        ? "Public key dan private key VAPID cocok (berpasangan)."
        : "TIDAK COCOK! NEXT_PUBLIC_VAPID_PUBLIC_KEY tidak berpasangan dengan VAPID_PRIVATE_KEY di server.",
    };
  } catch (err: any) {
    return {
      hasPublic: true,
      hasPrivate: true,
      hasSubject: Boolean(subj),
      pairValid: false,
      serverPublicFingerprint: fp(pub),
      derivedPublicFingerprint: null,
      detail: `Format private key VAPID tidak valid: ${err?.message || "unknown error"}`,
    };
  }
}

export async function GET(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json(
      { status: false, message: "Akses ditolak. Khusus admin." },
      { status: 401 }
    );
  }

  try {
    await ensurePushSubscriptionsTable();
    const endpoint = (req.nextUrl.searchParams.get("endpoint") || "").trim();
    const vapidCheck = checkVapidKeyPair();

    let inDatabase = false;
    let totalSubscriptions = 0;

    const countRows = await query<any[]>("SELECT COUNT(*) AS cnt FROM `push_subscriptions`");
    totalSubscriptions = Number(countRows?.[0]?.cnt || 0);

    if (endpoint) {
      const rows = await query<any[]>(
        "SELECT id FROM `push_subscriptions` WHERE `endpoint` = ? LIMIT 1",
        [endpoint]
      );
      inDatabase = Boolean(rows && rows.length > 0);
    }

    return NextResponse.json({
      status: true,
      inDatabase,
      totalSubscriptions,
      vapid: vapidCheck,
    });
  } catch (err: any) {
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal memuat diagnosa server." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = getAdminSessionFromReq(req);
  if (!admin) {
    return NextResponse.json(
      { status: false, message: "Akses ditolak. Khusus admin." },
      { status: 401 }
    );
  }

  const vapidCheck = checkVapidKeyPair();
  if (!isWebPushConfigured()) {
    return NextResponse.json(
      {
        status: false,
        statusCode: 500,
        vapid: vapidCheck,
        message: "Kunci VAPID belum diatur di environment variable Hostinger.",
      },
      { status: 500 }
    );
  }

  if (vapidCheck.pairValid === false) {
    return NextResponse.json(
      {
        status: false,
        statusCode: 500,
        vapid: vapidCheck,
        message: vapidCheck.detail,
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
        { status: false, statusCode: 400, message: "Endpoint perangkat admin wajib dikirim." },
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
        { status: false, statusCode: 404, message: "Perangkat ini belum terdaftar untuk notifikasi push di MySQL." },
        { status: 404 }
      );
    }

    const result = await sendPushNotification(rows[0], {
      title: "Kas Cavallery",
      body: "Waktunya bayar kas bulan ini! (Tes Server Admin)",
      icon: "/images/cava-logo-round.png",
      badge: "/images/cava-logo-round.png",
      url: "/cavallery-kas",
      tag: "kas-cavallery-test",
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          status: false,
          statusCode: result.statusCode || 500,
          expired: Boolean(result.expired),
          error: result.error || "Gagal mengirim notifikasi tes.",
          vapid: vapidCheck,
          message: `Gagal (HTTP ${result.statusCode || 500}): ${result.error || "Unknown error"}`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: true,
      statusCode: result.statusCode || 201,
      vapid: vapidCheck,
      message: `Notifikasi tes terkirim! (Push service status: ${result.statusCode || 201})`,
    });
  } catch (err: any) {
    console.error("[POST /api/admin/push-test] error:", err?.message);
    return NextResponse.json(
      {
        status: false,
        statusCode: 500,
        error: err?.message,
        message: err?.message || "Gagal memproses tes notifikasi.",
      },
      { status: 500 }
    );
  }
}
