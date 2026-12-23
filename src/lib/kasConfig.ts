import { query, isMySqlConfigured } from "@/lib/mysql";

export interface KasBankConfig {
  bankName: string;
  accountNumber: string;
  accountOwner: string;
  isConfigured: boolean;
}

/**
 * Mengambil informasi rekening Transfer Antar Bank dari environment variable.
 * Menggunakan placeholder jelas jika env belum diisi (tidak mengarang nomor).
 */
export function getKasBankConfig(): KasBankConfig {
  const bankName = (process.env.NEXT_PUBLIC_KAS_BANK_NAME || "").trim();
  const accountNumber = (process.env.NEXT_PUBLIC_KAS_BANK_ACCOUNT || "").trim();
  const accountOwner = (process.env.NEXT_PUBLIC_KAS_BANK_OWNER || "").trim();

  const isConfigured = Boolean(bankName && accountNumber && accountOwner);

  return {
    bankName: bankName || "Nama Bank (Belum Diatur)",
    accountNumber: accountNumber || "ISI_DI_ENV",
    accountOwner: accountOwner || "Nama Pemilik Rekening",
    isConfigured,
  };
}

let alasanTolakEnsured = false;

/**
 * Migrasi aman non-destruktif: memastikan kolom `alasan_tolak` tersedia
 * di tabel `konfirmasi_kas` tanpa menghapus data yang sudah ada.
 */
export async function ensureKonfirmasiKasColumns(): Promise<void> {
  if (alasanTolakEnsured || !isMySqlConfigured()) return;
  try {
    const cols = await query<any[]>("SHOW COLUMNS FROM `konfirmasi_kas` LIKE 'alasan_tolak'");
    if (!cols || cols.length === 0) {
      await query(
        "ALTER TABLE `konfirmasi_kas` ADD COLUMN `alasan_tolak` TEXT NULL AFTER `status`"
      );
    }
    alasanTolakEnsured = true;
  } catch (err: any) {
    console.warn("[ensureKonfirmasiKasColumns] notice:", err?.message);
  }
}

export function formatWibDateTime(dateInput?: string | Date | null): string {
  if (!dateInput) return "-";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "-";
  const datePart = d.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart}, ${timePart.replace(".", ":")} WIB`;
}

/**
 * Ekstrak label bulan+tahun utama dari string periode (misal "1 Bulan (Desember 2026)").
 */
export function extractBaseMonthYear(periode?: string | null): string {
  if (!periode) return "";
  const match = String(periode).match(/\(([^)]+)\)/);
  if (match && match[1]) return match[1].trim().toLowerCase();
  return String(periode).split("[")[0].trim().toLowerCase();
}

/**
 * Ambil bulan (1-12) dan tahun berjalan berdasarkan zona waktu Asia/Jakarta (WIB).
 */
export function getCurrentJakartaMonthYear(date: Date = new Date()): {
  bulan: number;
  tahun: number;
  periodeKey: string;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);

  const tahun = Number(parts.find((p) => p.type === "year")?.value || date.getFullYear());
  const bulan = Number(parts.find((p) => p.type === "month")?.value || date.getMonth() + 1);
  return {
    bulan,
    tahun,
    periodeKey: `${tahun}-${String(bulan).padStart(2, "0")}`,
  };
}

let indexesEnsured = false;

/**
 * Migrasi index aman & non-destruktif untuk mempercepat query portal kas.
 */
export async function ensureKasPerformanceIndexes(): Promise<void> {
  if (indexesEnsured || !isMySqlConfigured()) return;
  const statements = [
    "CREATE INDEX `idx_konf_kas_anggota_status` ON `konfirmasi_kas` (`anggota_id`, `status`)",
    "CREATE INDEX `idx_konf_kas_status_created` ON `konfirmasi_kas` (`status`, `created_at`)",
    "CREATE INDEX `idx_iuran_tahun_bulan_status` ON `iuran_kas_bulanan` (`tahun`, `bulan`, `status`)",
    "CREATE INDEX `idx_pengeluaran_tahun_tgl` ON `pengeluaran_kas` (`tahun`, `tanggal`)",
    "CREATE INDEX `idx_pemasukan_tahun_tgl` ON `pemasukan_kas` (`tahun`, `tanggal`)",
  ];
  for (const sql of statements) {
    try {
      await query(sql);
    } catch {
      // Abaikan jika index sudah ada
    }
  }
  indexesEnsured = true;
}

let reminderTableEnsured = false;

export async function ensureKasReminderTable(): Promise<void> {
  if (reminderTableEnsured || !isMySqlConfigured()) return;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`kas_reminder_logs\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`periode_key\` VARCHAR(20) NOT NULL UNIQUE,
        \`unpaid_count\` INT NOT NULL DEFAULT 0,
        \`discord_sent\` TINYINT(1) NOT NULL DEFAULT 0,
        \`line_sent\` TINYINT(1) NOT NULL DEFAULT 0,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    reminderTableEnsured = true;
  } catch (err: any) {
    console.warn("[ensureKasReminderTable] notice:", err?.message);
  }
}

export const CAVALLERY_DIVISIONS = [
  "Sekretariat",
  "Bendahara",
  "Divisi Sosial Media",
  "Divisi Desain",
  "Divisi IT",
  "Divisi Kordinator Lapangan",
  "Divisi Esport",
  "Divisi Humas",
] as const;

let divisiPointsEnsured = false;

export async function ensureDivisiPointsTable(): Promise<void> {
  if (divisiPointsEnsured || !isMySqlConfigured()) return;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`divisi_kas_points\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`nama_divisi\` VARCHAR(100) NOT NULL UNIQUE,
        \`points\` INT NOT NULL DEFAULT 0,
        \`stars\` DECIMAL(2,1) NOT NULL DEFAULT 5.0,
        \`catatan\` VARCHAR(255) NULL,
        \`updated_by\` VARCHAR(100) NULL,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    for (const divName of CAVALLERY_DIVISIONS) {
      await query(
        `INSERT IGNORE INTO \`divisi_kas_points\` (\`nama_divisi\`, \`points\`, \`stars\`, \`catatan\`)
         VALUES (?, 0, 0.0, NULL)`,
        [divName]
      );
    }
    divisiPointsEnsured = true;
  } catch (err: any) {
    console.warn("[ensureDivisiPointsTable] notice:", err?.message);
  }
}
