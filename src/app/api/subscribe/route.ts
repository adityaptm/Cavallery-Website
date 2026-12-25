import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getUserSessionFromReq, getAdminSessionFromReq } from "@/lib/auth";
import { ensurePushSubscriptionsTable } from "@/lib/webPush";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userSession = getUserSessionFromReq(req);
  const adminSession = getAdminSessionFromReq(req);

  if ((!userSession || userSession.type !== "anggota") && !adminSession) {
    return NextResponse.json({ status: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensurePushSubscriptionsTable();
    const endpoint = req.nextUrl.searchParams.get("endpoint") || "";
    if (!endpoint) {
      return NextResponse.json({ status: true, subscribed: false });
    }

    const rows = await query<any[]>(
      "SELECT id FROM `push_subscriptions` WHERE `endpoint` = ? LIMIT 1",
      [endpoint]
    );
    return NextResponse.json({
      status: true,
      subscribed: Boolean(rows && rows.length > 0),
    });
  } catch (err: any) {
    return NextResponse.json({ status: false, message: err?.message || "Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userSession = getUserSessionFromReq(req);
  const adminSession = getAdminSessionFromReq(req);

  if ((!userSession || userSession.type !== "anggota") && !adminSession) {
    return NextResponse.json(
      { status: false, message: "Silakan login sebagai anggota untuk mengaktifkan notifikasi." },
      { status: 401 }
    );
  }

  try {
    await ensurePushSubscriptionsTable();
    const body = await req.json();
    const subscription = body?.subscription || body;
    const endpoint = String(subscription?.endpoint || "").trim();
    const p256dh = String(subscription?.keys?.p256dh || "").trim();
    const auth = String(subscription?.keys?.auth || "").trim();

    if (!endpoint || !p256dh || !auth || !endpoint.startsWith("https://")) {
      return NextResponse.json(
        { status: false, message: "Data subscription push tidak valid." },
        { status: 400 }
      );
    }

    const anggotaId = userSession && userSession.type === "anggota" ? userSession.id : null;
    const adminId = adminSession ? adminSession.id : null;
    const userAgent = (req.headers.get("user-agent") || "").slice(0, 255) || null;

    await query(
      `INSERT INTO \`push_subscriptions\` (\`anggota_id\`, \`admin_id\`, \`endpoint\`, \`p256dh\`, \`auth\`, \`user_agent\`)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         \`anggota_id\` = COALESCE(VALUES(\`anggota_id\`), \`anggota_id\`),
         \`admin_id\` = COALESCE(VALUES(\`admin_id\`), \`admin_id\`),
         \`p256dh\` = VALUES(\`p256dh\`),
         \`auth\` = VALUES(\`auth\`),
         \`user_agent\` = VALUES(\`user_agent\`),
         \`updated_at\` = CURRENT_TIMESTAMP`,
      [anggotaId, adminId, endpoint, p256dh, auth, userAgent]
    );

    return NextResponse.json({
      status: true,
      message: "Notifikasi kas berhasil diaktifkan untuk perangkat ini!",
    });
  } catch (err: any) {
    console.error("[POST /api/subscribe] error:", err?.message);
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal menyimpan subscription notifikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const userSession = getUserSessionFromReq(req);
  const adminSession = getAdminSessionFromReq(req);

  if ((!userSession || userSession.type !== "anggota") && !adminSession) {
    return NextResponse.json({ status: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensurePushSubscriptionsTable();
    const body = await req.json().catch(() => ({}));
    const endpoint = String(body?.endpoint || req.nextUrl.searchParams.get("endpoint") || "").trim();

    if (!endpoint) {
      return NextResponse.json({ status: false, message: "Endpoint wajib diisi." }, { status: 400 });
    }

    await query("DELETE FROM `push_subscriptions` WHERE `endpoint` = ?", [endpoint]);
    return NextResponse.json({ status: true, message: "Notifikasi dinonaktifkan pada perangkat ini." });
  } catch (err: any) {
    return NextResponse.json({ status: false, message: err?.message || "Gagal menghapus subscription." }, { status: 500 });
  }
}
