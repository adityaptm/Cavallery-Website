import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getYearlyKasMatrix, MONTH_NAMES_ID } from "@/lib/kasMatrix";
import {
  getCurrentJakartaMonthYear,
  ensureKasReminderTable,
} from "@/lib/kasConfig";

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

  try {
    await ensureKasReminderTable();

    const jakarta = getCurrentJakartaMonthYear();
    const periodeLabel = `${MONTH_NAMES_ID[jakarta.bulan - 1]} ${jakarta.tahun}`;
    const force = req.nextUrl.searchParams.get("force") === "1";

    // Cegah kirim ganda per periode
    if (!force) {
      const existing = await query<any[]>(
        "SELECT id, created_at FROM `kas_reminder_logs` WHERE `periode_key` = ? LIMIT 1",
        [jakarta.periodeKey]
      );
      if (existing && existing.length > 0) {
        return NextResponse.json({
          status: true,
          skipped: true,
          message: `Pengingat periode ${periodeLabel} sudah pernah dikirim.`,
          periode: periodeLabel,
        });
      }
    }

    const matrix = await getYearlyKasMatrix(jakarta.tahun);
    const regularRows = (matrix.matrixRows || []).filter((r: any) => !r.isAdminRole);

    let unpaidCount = 0;
    for (const r of regularRows) {
      const cell = r.months?.[jakarta.bulan] || r.months?.[String(jakarta.bulan)];
      const st = typeof cell === "string" ? cell : cell?.status;
      if (st !== "diverifikasi" && st !== "not_joined") {
        unpaidCount += 1;
      }
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://cavallery.id").replace(/\/$/, "");
    const kasUrl = `${siteUrl}/cavallery-kas`;

    // Tanpa data pribadi anggota (hanya periode, jumlah belum bayar, dan link kas)
    const messageText = [
      `Pengingat Iuran Kas Cavallery`,
      `Periode: ${periodeLabel}`,
      `Belum terverifikasi/bayar: ${unpaidCount} anggota`,
      `Bayar & cek status kas: ${kasUrl}`,
    ].join("\n");

    let discordSent = false;
    let lineSent = false;
    const errors: string[] = [];

    // 1. Kirim ke Discord Webhook (opsional via env)
    const discordWebhook = (process.env.DISCORD_KAS_WEBHOOK_URL || "").trim();
    if (discordWebhook) {
      try {
        const res = await fetch(discordWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: messageText }),
        });
        discordSent = res.ok;
        if (!res.ok) errors.push(`Discord HTTP ${res.status}`);
      } catch (e: any) {
        errors.push(`Discord error: ${e?.message}`);
      }
    }

    // 2. Kirim ke LINE Messaging API Push (bukan LINE Notify)
    const lineToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || "").trim();
    const lineTo = (process.env.LINE_GROUP_ID || process.env.LINE_TO_ID || "").trim();
    if (lineToken && lineTo) {
      try {
        const res = await fetch("https://api.line.me/v2/bot/message/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${lineToken}`,
          },
          body: JSON.stringify({
            to: lineTo,
            messages: [{ type: "text", text: messageText }],
          }),
        });
        lineSent = res.ok;
        if (!res.ok) errors.push(`LINE HTTP ${res.status}`);
      } catch (e: any) {
        errors.push(`LINE error: ${e?.message}`);
      }
    }

    await query(
      `INSERT INTO \`kas_reminder_logs\` (\`periode_key\`, \`unpaid_count\`, \`discord_sent\`, \`line_sent\`)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         \`unpaid_count\` = VALUES(\`unpaid_count\`),
         \`discord_sent\` = VALUES(\`discord_sent\`),
         \`line_sent\` = VALUES(\`line_sent\`)`,
      [jakarta.periodeKey, unpaidCount, discordSent ? 1 : 0, lineSent ? 1 : 0]
    );

    return NextResponse.json({
      status: true,
      periode: periodeLabel,
      periodeKey: jakarta.periodeKey,
      unpaidCount,
      discordSent,
      lineSent,
      errors: errors.length > 0 ? errors : undefined,
      message: "Pengingat iuran kas selesai diproses.",
    });
  } catch (err: any) {
    console.error("[CRON kas-reminder] error:", err?.message);
    return NextResponse.json(
      { status: false, message: err?.message || "Gagal menjalankan cron pengingat kas." },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
