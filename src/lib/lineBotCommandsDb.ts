import { query, isMySqlConfigured } from "@/lib/mysql";

export interface LineBotCommand {
  id: number;
  keyword: string;
  aliases: string[];
  title: string;
  subtitle: string;
  description: string;
  button_label: string;
  button_url: string;
  header_color: string;
  button_color: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

const DEFAULT_COMMANDS: Omit<LineBotCommand, "id" | "created_at" | "updated_at">[] = [
  {
    keyword: "kas",
    aliases: ["kas", "!kas", "/kas", "#kas", "cek kas", "lihat kas", "info kas", "status kas"],
    title: "Halaman Kas Internal",
    subtitle: "Cavallery Kas",
    description:
      "Rincian status kas & transparansi keuangan organisasi Cavallery dapat dilihat melalui tautan di bawah ini:",
    button_label: "Lihat Halaman Kas",
    button_url: "https://cavallery.id/internal/iuran-kas-xv7r2q",
    header_color: "#38BDF8",
    button_color: "#0284C7",
    is_active: true,
  },
  {
    keyword: "bayar kas",
    aliases: ["bayar kas", "bayarkas", "!bayarkas", "/bayarkas", "!bayar kas", "/bayar kas", "bayar iuran", "iuran kas"],
    title: "Pembayaran Kas",
    subtitle: "Cavallery Kas",
    description:
      "Untuk melakukan pembayaran iuran kas Cavallery, silakan klik tombol di bawah ini:",
    button_label: "Bayar Kas Sekarang",
    button_url: "https://cavallery.id/cavallery-kas",
    header_color: "#22C55E",
    button_color: "#16A34A",
    is_active: true,
  },
  {
    keyword: "tiket",
    aliases: ["tiket", "!tiket", "/tiket", "#tiket", "helpdesk", "!helpdesk", "/helpdesk", "lapor", "lapor it", "bantuan it"],
    title: "Helpdesk & Tiket IT Cavallery",
    subtitle: "Divisi IT & Webmaster",
    description:
      "Mengalami kendala saat bayar kas, login, KTA digital, atau bug website? Buat tiket bantuan agar langsung ditangani tim IT:",
    button_label: "Buka Halaman Helpdesk",
    button_url: "https://cavallery.id/helpdesk",
    header_color: "#FF6B1A",
    button_color: "#FF6B1A",
    is_active: true,
  },
];

let tableEnsured = false;

export async function ensureLineBotCommandsTable(): Promise<void> {
  if (!isMySqlConfigured() || tableEnsured) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`line_bot_commands\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`keyword\` VARCHAR(100) NOT NULL UNIQUE,
        \`aliases\` TEXT NOT NULL,
        \`title\` VARCHAR(150) NOT NULL,
        \`subtitle\` VARCHAR(100) DEFAULT 'Cavallery Bot',
        \`description\` TEXT NOT NULL,
        \`button_label\` VARCHAR(100) NOT NULL,
        \`button_url\` VARCHAR(500) NOT NULL,
        \`header_color\` VARCHAR(20) DEFAULT '#FF6B1A',
        \`button_color\` VARCHAR(20) DEFAULT '#FF6B1A',
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    for (const cmd of DEFAULT_COMMANDS) {
      await query(
        `INSERT IGNORE INTO \`line_bot_commands\`
         (\`keyword\`, \`aliases\`, \`title\`, \`subtitle\`, \`description\`, \`button_label\`, \`button_url\`, \`header_color\`, \`button_color\`, \`is_active\`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cmd.keyword,
          JSON.stringify(cmd.aliases),
          cmd.title,
          cmd.subtitle,
          cmd.description,
          cmd.button_label,
          cmd.button_url,
          cmd.header_color,
          cmd.button_color,
          cmd.is_active ? 1 : 0,
        ]
      );
    }

    tableEnsured = true;
  } catch (err: any) {
    console.warn("[ensureLineBotCommandsTable] notice:", err?.message);
  }
}

function parseRow(r: any): LineBotCommand {
  let aliases: string[] = [];
  try {
    const parsed = typeof r.aliases === "string" ? JSON.parse(r.aliases) : r.aliases;
    if (Array.isArray(parsed)) aliases = parsed.map(String);
  } catch {
    aliases = String(r.aliases || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return {
    id: Number(r.id),
    keyword: r.keyword,
    aliases,
    title: r.title,
    subtitle: r.subtitle || "Cavallery Bot",
    description: r.description,
    button_label: r.button_label,
    button_url: r.button_url,
    header_color: r.header_color || "#FF6B1A",
    button_color: r.button_color || "#FF6B1A",
    is_active: Boolean(r.is_active),
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

export async function getAllLineBotCommands(): Promise<LineBotCommand[]> {
  if (!isMySqlConfigured()) {
    return DEFAULT_COMMANDS.map((c, idx) => ({ ...c, id: idx + 1 }));
  }

  try {
    await ensureLineBotCommandsTable();
    const rows = await query<any[]>("SELECT * FROM `line_bot_commands` ORDER BY `id` ASC");
    return (rows || []).map(parseRow);
  } catch (err: any) {
    console.warn("[getAllLineBotCommands] fallback:", err?.message);
    return DEFAULT_COMMANDS.map((c, idx) => ({ ...c, id: idx + 1 }));
  }
}
