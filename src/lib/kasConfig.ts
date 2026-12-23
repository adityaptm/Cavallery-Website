import { query, isMySqlConfigured } from "@/lib/mysql";
import { CAVALLERY_DIVISIONS } from "@/lib/kasShared";

export * from "@/lib/kasShared";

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
