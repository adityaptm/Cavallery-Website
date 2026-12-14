import { query, isMySqlConfigured } from "@/lib/mysql";

export interface JoinDivisionItem {
  id: string;
  name: string;
  summary: string;
  subDivisions: string[];
  tasks: string;
}

export interface JoinSelectionStep {
  stepNumber: number;
  stageLabel: string;
  platform: string;
  title: string;
  description: string;
  userAction: string;
  icon: string;
}

export interface JoinFaqItem {
  question: string;
  answer: string;
}

export interface JoinFaqGroup {
  id: string;
  categoryTitle: string;
  items: JoinFaqItem[];
}

export interface JoinPageMasterData {
  requirements: string[];
  divisions: JoinDivisionItem[];
  selectionSteps: JoinSelectionStep[];
  faqGroups: JoinFaqGroup[];
}

export const DEFAULT_JOIN_PAGE_MASTER_DATA: JoinPageMasterData = {
  requirements: [
    "Punya akun LINE aktif, karena grup utama Cavallery saat ini ada di sana.",
    "Punya Discord. Dipakai untuk interview singkat, dan di sana juga tempat komunitas kita ngobrol bareng.",
    "Bersedia memberikan nomor WhatsApp kalau diterima setelah interview, untuk masuk grup admin.",
    "Terbuka untuk semua umur.",
    "Khusus Koordinasi Lapangan dan Dokumenter Event: berdomisili di Jabodetabek.",
  ],
  divisions: [
    {
      id: "lapangan-event",
      name: "Lapangan & Event",
      summary: "Kegiatan offline dan dokumentasi",
      subDivisions: ["Koordinasi Lapangan", "Dokumenter Event"],
      tasks:
        "Mengatur jalannya kegiatan offline, gathering, project theater/event, serta mendokumentasikan momen kebersamaan Cavallery (khusus domisili Jabodetabek).",
    },
    {
      id: "media",
      name: "Media",
      summary: "Konten dan akun sosial",
      subDivisions: ["Content Planner", "Social Media Handler", "Copywriter"],
      tasks:
        "Merencanakan ide konten, mengelola jadwal posting akun media sosial resmi Cavallery, dan menulis caption serta copywriting yang menarik.",
    },
    {
      id: "kreatif",
      name: "Kreatif",
      summary: "Desain, ilustrasi, dan video",
      subDivisions: ["Designer Graphic", "Artist 2D", "3D Modeler", "Video Editor"],
      tasks:
        "Membuat aset visual grafis, ilustrasi 2D/3D, poster project, serta mengedit video Reels, TikTok, dan aftermovie kegiatan fanbase.",
    },
    {
      id: "esports",
      name: "eSports",
      summary: "Tim dan kegiatan game",
      subDivisions: ["Admin eSports", "Social Media Handler eSports"],
      tasks:
        "Mengelola divisi game dan komunitas eSports Cavallery, mengadakan mabar/turnamen, serta mengelola update sosial media khusus eSports.",
    },
    {
      id: "komunitas",
      name: "Komunitas",
      summary: "Anggota dan hubungan luar",
      subDivisions: ["Humas", "Moderator"],
      tasks:
        "Menjaga komunikasi dengan fanbase lain atau pihak eksternal, menyambut anggota baru, serta menjaga kondusivitas grup komunitas.",
    },
    {
      id: "teknologi",
      name: "Teknologi",
      summary: "Situs dan mini game",
      subDivisions: ["Web / Developer"],
      tasks:
        "Mengembangkan dan merawat website resmi Cavallery, fitur portal anggota/kas, sistem bot, serta mini game komunitas (#GameRine).",
    },
    {
      id: "usulan-sendiri",
      name: "Usulan sendiri",
      summary: "Punya ide peran lain? Ajukan di sini",
      subDivisions: ["Terbuka buat idemu"],
      tasks:
        "Punya keahlian atau ide peran khusus yang belum tercantum di atas? Ceritakan peran yang kamu mau dan kontribusinya buat Cavallery.",
    },
  ],
  selectionSteps: [
    {
      stepNumber: 1,
      stageLabel: "Tahap 1 · Website",
      platform: "Website",
      title: "Daftar online",
      description: "Isi form dan kirim.",
      userAction: "Catat nomor pendaftaranmu",
      icon: "📝",
    },
    {
      stepNumber: 2,
      stageLabel: "Tahap 2 · Tim Cavallery",
      platform: "Tim Cavallery",
      title: "Seleksi administrasi",
      description: "Tim memeriksa kelengkapan dan jawaban form.",
      userAction: "Tunggu kabar lewat LINE",
      icon: "🔍",
    },
    {
      stepNumber: 3,
      stageLabel: "Tahap 3 · Discord",
      platform: "Discord",
      title: "Interview singkat",
      description: "Ngobrol soal divisi pilihanmu, santai saja.",
      userAction: "Siapkan Discord dan waktu luang",
      icon: "🎧",
    },
    {
      stepNumber: 4,
      stageLabel: "Tahap 4 · Tim Cavallery",
      platform: "Tim Cavallery",
      title: "Evaluasi akhir",
      description: "Hasil interview dibahas bersama dengan ukuran yang sama.",
      userAction: "Tidak ada, tinggal tunggu",
      icon: "⚖️",
    },
    {
      stepNumber: 5,
      stageLabel: "Tahap 5 · LINE",
      platform: "LINE",
      title: "Pengumuman",
      description: "Yang diterima akan kami chat pribadi lewat LINE. Jadwalnya menyusul.",
      userAction: "Pantau chat LINE. Kalau diterima, di sana kami minta nomor WhatsApp-mu",
      icon: "📣",
    },
    {
      stepNumber: 6,
      stageLabel: "Tahap 6 · Grup admin WhatsApp",
      platform: "Grup admin WhatsApp",
      title: "Onboarding",
      description: "Kenalan dengan tim, cara kerja, aturan main, dan tugas divisimu.",
      userAction: "Masuk grup dan mulai berkarya bareng kami",
      icon: "🚀",
    },
  ],
  faqGroups: [
    {
      id: "sebelum-daftar",
      categoryTitle: "Sebelum daftar",
      items: [
        {
          question: "Belum punya pengalaman, boleh daftar?",
          answer:
            "Boleh banget. Yang kami lihat adalah kemauan belajar, komitmen, dan enak diajak kerja bareng. Yang baru mulai ngulik juga diterima daftar, dan pengalaman sebelumnya tidak wajib.",
        },
        {
          question: "Ada batas umur?",
          answer: "Tidak ada, terbuka untuk semua umur.",
        },
        {
          question: "Saya di luar Jabodetabek, bisa daftar?",
          answer:
            "Bisa. Pengecualiannya Koordinasi Lapangan dan Dokumenter Event, yang wajib berdomisili di Jabodetabek karena sebagian besar event ada di sana.",
        },
        {
          question: "Apa saja yang perlu disiapkan?",
          answer:
            "LINE aktif (grup utama), Discord (interview singkat dan tempat ngobrol komunitas), dan kesediaan memberikan nomor WhatsApp kalau diterima. Kalau punya portofolio, siapkan linknya.",
        },
      ],
    },
    {
      id: "soal-divisi",
      categoryTitle: "Soal divisi",
      items: [
        {
          question: "Boleh pilih dua divisi?",
          answer:
            "Boleh: satu divisi utama (wajib) dan satu cadangan (opsional). Keduanya harus berbeda.",
        },
        {
          question: "Designer Graphic itu untuk fanbase atau eSports?",
          answer:
            "Perannya satu, penempatannya dua. Di form kamu pilih mau ditempatkan di Fanbase atau eSports.",
        },
        {
          question: "Peran yang saya mau tidak ada di daftar?",
          answer:
            "Pilih Usulan sendiri, lalu ceritakan peran yang kamu mau, apa yang akan dikerjakan, dan manfaatnya buat Cavallery. Kami terbuka buat idemu.",
        },
        {
          question: "Harus kirim portofolio?",
          answer:
            "Tidak wajib, di semua divisi. Kalau punya, tempel linknya (Drive, Behance, dan sejenisnya) dan pastikan aksesnya bisa dibuka. Karya latihan juga boleh.",
        },
      ],
    },
    {
      id: "mengisi-form",
      categoryTitle: "Mengisi form",
      items: [
        {
          question: "Berapa lama mengisinya?",
          answer:
            "Sekitar 5–10 menit, terdiri dari data diri, pertanyaan umum, pilihan divisi, lalu halaman tinjau sebelum kirim.",
        },
        {
          question: "Kalau belum selesai, isian hilang?",
          answer:
            "Tidak. Draf tersimpan otomatis di browser yang kamu pakai, selama data browser tidak dihapus. Kalau pakai perangkat bersama, tekan Hapus draf setelah selesai.",
        },
      ],
    },
    {
      id: "setelah-daftar",
      categoryTitle: "Setelah daftar",
      items: [
        {
          question: "Interview-nya seperti apa?",
          answer:
            "Ngobrol singkat lewat Discord. Ada pertanyaan umum, hal teknis sesuai divisi, dan contoh situasi. Santai saja, ceritakan apa adanya.",
        },
        {
          question: "Bagaimana tahu kalau diterima?",
          answer:
            "Yang diterima akan kami chat pribadi lewat LINE. Jadwal pengumumannya menyusul.",
        },
        {
          question: "Kapan nomor WhatsApp diminta?",
          answer:
            "Hanya setelah kamu diterima, lewat chat pribadi di LINE, untuk masuk grup admin. Form ini tidak meminta nomormu.",
        },
        {
          question: "Datanya dipakai buat apa?",
          answer:
            "Hanya untuk proses seleksi. Data pendaftaran hanya digunakan oleh tim Cavallery untuk keperluan rekrutmen.",
        },
      ],
    },
  ],
};

let tableEnsured = false;

async function ensureJoinMasterDataTable(): Promise<void> {
  if (!isMySqlConfigured() || tableEnsured) return;

  try {
    await query(`
      CREATE TABLE IF NOT EXISTS \`join_page_master_data\` (
        \`id\` INT PRIMARY KEY,
        \`config_json\` LONGTEXT NOT NULL,
        \`updated_by\` VARCHAR(100) NULL,
        \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
  } catch (err: any) {
    console.warn("[ensureJoinMasterDataTable] notice:", err?.message);
  }
}

export async function getJoinPageMasterData(): Promise<JoinPageMasterData> {
  if (!isMySqlConfigured()) return DEFAULT_JOIN_PAGE_MASTER_DATA;

  try {
    await ensureJoinMasterDataTable();
    const rows = await query<any[]>(
      "SELECT `config_json` FROM `join_page_master_data` WHERE `id` = 1 LIMIT 1"
    );

    if (rows && rows.length > 0 && rows[0]?.config_json) {
      const parsed = JSON.parse(rows[0].config_json);
      return {
        requirements: Array.isArray(parsed.requirements)
          ? parsed.requirements
          : DEFAULT_JOIN_PAGE_MASTER_DATA.requirements,
        divisions: Array.isArray(parsed.divisions)
          ? parsed.divisions
          : DEFAULT_JOIN_PAGE_MASTER_DATA.divisions,
        selectionSteps: Array.isArray(parsed.selectionSteps)
          ? parsed.selectionSteps
          : DEFAULT_JOIN_PAGE_MASTER_DATA.selectionSteps,
        faqGroups: Array.isArray(parsed.faqGroups)
          ? parsed.faqGroups
          : DEFAULT_JOIN_PAGE_MASTER_DATA.faqGroups,
      };
    }

    // Seed default into MySQL on first read
    await saveJoinPageMasterData(DEFAULT_JOIN_PAGE_MASTER_DATA, "system");
  } catch (err: any) {
    console.warn("[getJoinPageMasterData] fallback to default:", err?.message);
  }

  return DEFAULT_JOIN_PAGE_MASTER_DATA;
}

export async function saveJoinPageMasterData(
  data: JoinPageMasterData,
  updatedBy = "Admin"
): Promise<void> {
  if (!isMySqlConfigured()) return;
  await ensureJoinMasterDataTable();
  await query(
    `INSERT INTO \`join_page_master_data\` (\`id\`, \`config_json\`, \`updated_by\`)
     VALUES (1, ?, ?)
     ON DUPLICATE KEY UPDATE
       \`config_json\` = VALUES(\`config_json\`),
       \`updated_by\` = VALUES(\`updated_by\`)`,
    [JSON.stringify(data), updatedBy]
  );
}
