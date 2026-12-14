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
  kasNominalNote?: string;
  requirements: string[];
  adminRequirements?: string[];
  memberRequirements?: string[];
  volunteerRequirements?: string[];
  divisions: JoinDivisionItem[];
  selectionSteps: JoinSelectionStep[];
  faqGroups: JoinFaqGroup[];
}

export const DEFAULT_JOIN_PAGE_MASTER_DATA: JoinPageMasterData = {
  kasNominalNote: "Rp 30.000 (deposit 2 bulan)",
  requirements: [
    "Memiliki akun LINE yang aktif, karena grup koordinasi utama Cavallery saat ini berada di platform tersebut.",
    "Memiliki akun Discord yang digunakan untuk sesi wawancara singkat serta forum diskusi komunitas.",
    "Bersedia memberikan nomor WhatsApp apabila dinyatakan diterima setelah tahap wawancara untuk bergabung ke grup pengurus.",
    "Terbuka untuk seluruh kalangan usia.",
    "Khusus divisi Koordinasi Lapangan dan Dokumenter Event: berdomisili di wilayah Jabodetabek.",
  ],
  adminRequirements: [
    "Memiliki akun LINE yang aktif, karena grup koordinasi utama Cavallery saat ini berada di platform tersebut.",
    "Memiliki akun Discord yang digunakan untuk sesi wawancara singkat serta forum diskusi komunitas.",
    "Bersedia memberikan nomor WhatsApp apabila dinyatakan diterima setelah tahap wawancara untuk bergabung ke grup pengurus.",
    "Terbuka untuk seluruh kalangan usia.",
    "Khusus divisi Koordinasi Lapangan dan Dokumenter Event: berdomisili di wilayah Jabodetabek.",
  ],
  memberRequirements: [
    "Merupakan penggemar dan mendukung Erine JKT48 (Catherina Vallencia) sebagai oshi.",
    "Memiliki akun LINE yang aktif untuk bergabung ke dalam grup koordinasi resmi Cavallery.",
    "Bersedia mematuhi tata tertib komunitas serta menjaga nama baik Cavallery.",
    "Bersedia membayar uang kas sesuai standar minimum yang ditetapkan Cavallery sebesar Rp 30.000 (deposit 2 bulan), dengan penagihan setiap tanggal 25.",
    "Terbuka untuk seluruh kalangan usia dan domisili di seluruh Indonesia.",
  ],
  volunteerRequirements: [
    "Diutamakan bagi anggota Cavallery yang berminat berkontribusi langsung dalam proyek atau kegiatan event.",
    "Terbuka juga untuk umum yang memiliki niat tulus membantu menyukseskan proyek dukungan untuk Erine JKT48.",
    "Memiliki akun LINE atau WhatsApp yang aktif untuk koordinasi dan briefing panitia.",
    "Bersedia mengikuti arahan koordinator lapangan serta menjaga ketertiban selama kegiatan berlangsung.",
    "Bertanggung jawab menyelesaikan tugas yang diberikan hingga seluruh rangkaian acara selesai.",
  ],
  divisions: [
    {
      id: "lapangan-event",
      name: "Lapangan & Event",
      summary: "Kegiatan luring (offline) dan dokumentasi",
      subDivisions: ["Koordinasi Lapangan", "Dokumenter Event"],
      tasks:
        "Mengatur jalannya kegiatan luring, gathering, proyek teater maupun acara komunitas, serta mendokumentasikan seluruh rangkaian kegiatan Cavallery (khusus domisili Jabodetabek).",
    },
    {
      id: "media",
      name: "Media",
      summary: "Konten dan pengelolaan media sosial",
      subDivisions: ["Content Planner", "Social Media Handler", "Copywriter"],
      tasks:
        "Menyusun perencanaan konten, mengelola jadwal publikasi pada akun media sosial resmi Cavallery, serta menulis takarir (caption) dan materi komunikasi yang informatif.",
    },
    {
      id: "kreatif",
      name: "Kreatif",
      summary: "Desain grafis, ilustrasi, dan video",
      subDivisions: ["Designer Graphic", "Artist 2D", "3D Modeler", "Video Editor"],
      tasks:
        "Membuat aset visual grafis, ilustrasi 2D/3D, poster proyek, serta menyunting video Reels, TikTok, dan dokumentasi kegiatan fanbase.",
    },
    {
      id: "esports",
      name: "eSports",
      summary: "Tim dan kegiatan komunitas gim",
      subDivisions: ["Admin eSports", "Social Media Handler eSports"],
      tasks:
        "Mengelola divisi gim dan komunitas eSports Cavallery, menyelenggarakan turnamen atau kegiatan bermain bersama, serta mengelola publikasi media sosial khusus eSports.",
    },
    {
      id: "komunitas",
      name: "Komunitas",
      summary: "Anggota dan hubungan eksternal",
      subDivisions: ["Humas", "Moderator"],
      tasks:
        "Menjaga komunikasi dengan fanbase lain maupun pihak eksternal, menyambut anggota baru, serta menjaga ketertiban dan kenyamanan grup komunitas.",
    },
    {
      id: "usulan-sendiri",
      name: "Usulan Sendiri",
      summary: "Memiliki gagasan peran lain? Ajukan di sini",
      subDivisions: ["Terbuka untuk gagasan baru"],
      tasks:
        "Apabila Anda memiliki keahlian atau gagasan peran khusus yang belum tercantum di atas, silakan uraikan peran yang diinginkan beserta kontribusinya bagi Cavallery.",
    },
  ],
  selectionSteps: [
    {
      stepNumber: 1,
      stageLabel: "Tahap 1 · Situs Web",
      platform: "Website",
      title: "Pendaftaran Daring",
      description: "Lengkapi formulir pendaftaran dan kirimkan data Anda.",
      userAction: "Catat nomor pendaftaran Anda sebagai bukti pengajuan.",
      icon: "bx bx-edit-alt",
    },
    {
      stepNumber: 2,
      stageLabel: "Tahap 2 · Tim Cavallery",
      platform: "Tim Cavallery",
      title: "Seleksi Administrasi",
      description: "Tim akan memeriksa kelengkapan data serta jawaban formulir Anda.",
      userAction: "Menunggu pemberitahuan lebih lanjut melalui LINE.",
      icon: "bx bx-search-alt",
    },
    {
      stepNumber: 3,
      stageLabel: "Tahap 3 · Discord",
      platform: "Discord",
      title: "Wawancara Singkat",
      description: "Sesi diskusi singkat mengenai divisi yang Anda pilih.",
      userAction: "Siapkan akun Discord dan luangkan waktu sesuai jadwal.",
      icon: "bx bx-headphone",
    },
    {
      stepNumber: 4,
      stageLabel: "Tahap 4 · Tim Cavallery",
      platform: "Tim Cavallery",
      title: "Evaluasi Akhir",
      description: "Hasil wawancara dibahas bersama tim dengan standar penilaian yang sama.",
      userAction: "Menunggu hasil evaluasi dari tim seleksi.",
      icon: "bx bx-check-double",
    },
    {
      stepNumber: 5,
      stageLabel: "Tahap 5 · LINE",
      platform: "LINE",
      title: "Pengumuman Hasil",
      description: "Kandidat yang dinyatakan diterima akan dihubungi secara pribadi melalui LINE.",
      userAction:
        "Pantau pesan masuk LINE Anda. Apabila diterima, tim kami akan meminta nomor WhatsApp Anda melalui chat tersebut.",
      icon: "bx bx-bell",
    },
    {
      stepNumber: 6,
      stageLabel: "Tahap 6 · Grup Admin WhatsApp",
      platform: "Grup Admin WhatsApp",
      title: "Masa Orientasi (Onboarding)",
      description: "Pengenalan tim, alur kerja, tata tertib, serta pembagian tugas divisi.",
      userAction: "Bergabung ke grup pengurus dan mulai berkontribusi bersama tim.",
      icon: "bx bx-rocket",
    },
  ],
  faqGroups: [
    {
      id: "sebelum-daftar",
      categoryTitle: "Sebelum Mendaftar",
      items: [
        {
          question: "Apakah pendaftar yang belum memiliki pengalaman diperbolehkan mendaftar?",
          answer:
            "Diperbolehkan. Kami mengutamakan kemauan belajar, komitmen, dan kemampuan bekerja sama dalam tim. Pendaftar yang baru mulai mempelajari bidang terkait tetap dipersilakan mendaftar dan pengalaman sebelumnya tidak diwajibkan.",
        },
        {
          question: "Apakah terdapat batasan usia?",
          answer: "Tidak ada batasan usia. Pendaftaran terbuka bagi seluruh kalangan.",
        },
        {
          question: "Apakah pendaftar di luar Jabodetabek dapat mengikuti seleksi?",
          answer:
            "Dapat mengikuti seleksi. Pengecualian berlaku untuk divisi Koordinasi Lapangan dan Dokumenter Event yang diwajibkan berdomisili di Jabodetabek karena mayoritas kegiatan luring dilaksanakan di wilayah tersebut.",
        },
        {
          question: "Apa saja hal yang perlu dipersiapkan?",
          answer:
            "Akun LINE yang aktif (grup koordinasi utama), akun Discord (sesi wawancara dan diskusi komunitas), kesediaan membayar uang kas setiap tanggal 25 sesuai ketentuan pengurus, serta kesediaan memberikan nomor WhatsApp apabila diterima. Apabila memiliki portofolio, silakan siapkan tautannya.",
        },
      ],
    },
    {
      id: "soal-divisi",
      categoryTitle: "Mengenai Divisi",
      items: [
        {
          question: "Apakah pendaftar diperbolehkan memilih dua divisi?",
          answer:
            "Diperbolehkan: satu divisi utama (wajib) dan satu divisi cadangan (opsional). Kedua pilihan tersebut harus berbeda.",
        },
        {
          question: "Apakah posisi Designer Graphic diperuntukkan bagi fanbase atau eSports?",
          answer:
            "Perannya berada dalam satu kategori dengan dua penempatan. Pada formulir, Anda dapat memilih penempatan di Fanbase atau eSports.",
        },
        {
          question: "Bagaimana jika peran yang diinginkan tidak tersedia di daftar?",
          answer:
            "Pilih opsi Usulan Sendiri, kemudian jelaskan peran yang diinginkan, ruang lingkup tugasnya, serta manfaatnya bagi Cavallery. Kami terbuka terhadap gagasan baru.",
        },
        {
          question: "Apakah portofolio wajib dilampirkan?",
          answer:
            "Tidak wajib untuk seluruh divisi. Namun apabila memiliki portofolio, silakan cantumkan tautannya (Google Drive, Behance, atau platform sejenis) dan pastikan akses tautan dapat dibuka. Karya latihan juga diperbolehkan.",
        },
      ],
    },
    {
      id: "mengisi-form",
      categoryTitle: "Pengisian Formulir",
      items: [
        {
          question: "Berapa lama waktu yang dibutuhkan untuk mengisi formulir?",
          answer:
            "Sekitar 5 hingga 10 menit, terdiri dari pengisian data diri, pertanyaan umum, pemilihan divisi, serta tinjauan ulang sebelum pengiriman.",
        },
        {
          question: "Apakah data yang sudah diisi akan hilang jika belum selesai?",
          answer:
            "Tidak. Draf tersimpan secara otomatis pada peramban (browser) yang Anda gunakan selama data peramban tidak dihapus. Apabila menggunakan perangkat bersama, silakan hapus draf setelah selesai.",
        },
      ],
    },
    {
      id: "setelah-daftar",
      categoryTitle: "Setelah Pendaftaran",
      items: [
        {
          question: "Bagaimana pelaksanaan sesi wawancara?",
          answer:
            "Wawancara dilaksanakan secara singkat melalui Discord. Materi mencakup pertanyaan umum, pengetahuan teknis sesuai divisi, serta studi kasus ringan.",
        },
        {
          question: "Bagaimana cara mengetahui hasil seleksi?",
          answer:
            "Kandidat yang dinyatakan diterima akan dihubungi secara pribadi melalui pesan LINE sesuai jadwal pengumuman.",
        },
        {
          question: "Kapan nomor WhatsApp akan diminta?",
          answer:
            "Nomor WhatsApp hanya diminta setelah Anda dinyatakan diterima, melalui pesan pribadi di LINE, untuk keperluan penggabungan ke grup pengurus. Formulir pendaftaran tidak meminta nomor WhatsApp.",
        },
        {
          question: "Untuk keperluan apa data pendaftaran digunakan?",
          answer:
            "Seluruh data hanya digunakan untuk keperluan proses seleksi dan administrasi internal tim Cavallery.",
        },
      ],
    },
  ],
};
