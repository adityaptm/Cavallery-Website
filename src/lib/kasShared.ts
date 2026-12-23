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
