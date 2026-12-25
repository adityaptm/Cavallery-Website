import * as webpushNs from "web-push";
import { query, isMySqlConfigured } from "@/lib/mysql";

// CJS/ESM interop aman untuk Next.js webpack + standalone + serverExternalPackages
const webpush: typeof import("web-push") =
  (webpushNs as any)?.setVapidDetails
    ? (webpushNs as unknown as typeof import("web-push"))
    : (webpushNs as any)?.default || (webpushNs as unknown as typeof import("web-push"));

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  tag?: string;
}

export interface StoredSubscription {
  id?: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}

let vapidConfigured = false;
let tableEnsured = false;

export function isWebPushConfigured(): boolean {
  const pub = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "").trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subj = (process.env.VAPID_SUBJECT || "mailto:admin@cavallery.id").trim();
  return Boolean(pub && priv && subj);
}

function ensureVapid(): boolean {
  if (vapidConfigured) return true;
  const pub = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || "").trim();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subj = (process.env.VAPID_SUBJECT || "mailto:admin@cavallery.id").trim();

  if (!pub || !priv) return false;
  webpush.setVapidDetails(subj, pub, priv);
  vapidConfigured = true;
  return true;
}

export async function ensurePushSubscriptionsTable(): Promise<void> {
  if (tableEnsured || !isMySqlConfigured()) return;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`push_subscriptions\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`anggota_id\` INT NULL,
        \`admin_id\` INT NULL,
        \`endpoint\` VARCHAR(512) NOT NULL,
        \`p256dh\` VARCHAR(255) NOT NULL,
        \`auth\` VARCHAR(255) NOT NULL,
        \`user_agent\` VARCHAR(255) NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY \`uk_push_endpoint\` (\`endpoint\`),
        INDEX \`idx_push_anggota\` (\`anggota_id\`),
        INDEX \`idx_push_admin\` (\`admin_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
  } catch (err: any) {
    console.warn("[ensurePushSubscriptionsTable] notice:", err?.message);
  }
}

export async function sendPushNotification(
  sub: StoredSubscription,
  payload: PushPayload
): Promise<{ ok: boolean; expired?: boolean; statusCode?: number; error?: string }> {
  if (!ensureVapid()) {
    return { ok: false, error: "VAPID keys belum dikonfigurasi di environment variable." };
  }

  const pushSub = {
    endpoint: sub.endpoint,
    keys: {
      p256dh: sub.p256dh,
      auth: sub.auth,
    },
  };

  try {
    const res = await webpush.sendNotification(
      pushSub,
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        icon: payload.icon || "/images/cava-logo-round.png",
        badge: payload.badge || "/images/cava-logo-round.png",
        url: payload.url || "/cavallery-kas",
        tag: payload.tag || "kas-cavallery",
      })
    );
    return { ok: true, statusCode: res.statusCode };
  } catch (err: any) {
    const code = Number(err?.statusCode || 0);
    // 404 / 410 = subscription kedaluwarsa atau dicabut oleh browser
    if (code === 404 || code === 410) {
      if (sub.id) {
        await query("DELETE FROM `push_subscriptions` WHERE `id` = ?", [sub.id]).catch(() => {});
      } else {
        await query("DELETE FROM `push_subscriptions` WHERE `endpoint` = ?", [sub.endpoint]).catch(() => {});
      }
      return { ok: false, expired: true, statusCode: code, error: "Subscription kedaluwarsa dan dihapus." };
    }
    return { ok: false, statusCode: code, error: err?.message || "Gagal mengirim notifikasi." };
  }
}
