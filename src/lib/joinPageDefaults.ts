export interface JoinDivisionItem {
  id: string;
  name: string;
  summary: string;
  subDivisions: string[];
  tasks: string;
  whatWeLookFor?: string;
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
  adminTitle?: string;
  kasNominalNote?: string;
  disabledRoles?: string[];
  requirements: string[];
  adminRequirements?: string[];
  memberRequirements?: string[];
  volunteerRequirements?: string[];
  divisions: JoinDivisionItem[];
  selectionSteps: JoinSelectionStep[];
  faqGroups: JoinFaqGroup[];
}

export const DEFAULT_JOIN_PAGE_MASTER_DATA: JoinPageMasterData = {
  adminTitle: "Join Admin Pengurus Cavallery 2027",
  kasNominalNote: "Rp 30.000 (deposit 2 bulan)",
  disabledRoles: [],
  requirements: [
    "Punya akun LINE aktif. Dipakai untuk menghubungimu soal hasil seleksi, dan grup member Cavallery ada di sana.",
    "Punya Discord. Dipakai untuk interview singkat, dan di sana juga tempat komunitas kita ngobrol bareng.",
    "Bersedia memberikan nomor WhatsApp kalau diterima setelah interview, untuk masuk Komunitas WhatsApp pengurus.",
    "Terbuka untuk semua umur.",
    "Khusus Koordinator Lapangan dan Dokumentasi Acara: berdomisili di Jabodetabek.",
  ],
  adminRequirements: [
    "Punya akun LINE aktif. Dipakai untuk menghubungimu soal hasil seleksi, dan grup member Cavallery ada di sana.",
    "Punya Discord. Dipakai untuk interview singkat, dan di sana juga tempat komunitas kita ngobrol bareng.",
    "Bersedia memberikan nomor WhatsApp kalau diterima setelah interview, untuk masuk Komunitas WhatsApp pengurus.",
    "Terbuka untuk semua umur.",
    "Khusus Koordinator Lapangan dan Dokumentasi Acara: berdomisili di Jabodetabek.",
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
      summary: "Kegiatan offline dan dokumentasi (Khusus Jabodetabek)",
      subDivisions: ["Koordinator Lapangan", "Dokumentasi Acara"],
      tasks:
        "Mengatur jalannya kegiatan offline, gathering, project teater, dan event komunitas, serta mendokumentasikan seluruh momen kegiatan Cavallery di lapangan. Wajib berdomisili di Jabodetabek.",
      whatWeLookFor:
        "Ramah, sigap di lapangan, enak diajak koordinasi, dan bersedia hadir langsung saat kegiatan offline di Jabodetabek. Pengalaman panitia tidak wajib.",
    },
    {
      id: "humas",
      name: "Humas",
      summary: "Hubungan luar, anggota, dan mediasi komunitas",
      subDivisions: ["Humas (termasuk Moderator & Mediasi Anggota)"],
      tasks:
        "Menjaga komunikasi dengan fanbase lain dan pihak eksternal, menyambut anggota baru, serta menjadi moderator dan mediator agar suasana grup komunitas tetap nyaman dan kondusif.",
      whatWeLookFor:
        "Komunikatif, sabar, objektif saat menengahi perbedaan pendapat, dan menjaga etika membawa nama Cavallery.",
    },
    {
      id: "desain-ilustrasi",
      name: "Desain & Ilustrasi",
      summary: "Desainer Grafis (Fanbase/Esports), Ilustrator 2D, 3D Modeler & Animator",
      subDivisions: [
        "Desainer Grafis (Fanbase / Esports)",
        "Ilustrator 2D",
        "3D Modeler & Animator (Blender, Cinema 4D, Roblox Studio)",
      ],
      tasks:
        "Membuat aset visual grafis untuk kebutuhan fanbase atau tim esports, menggambar ilustrasi/fanart 2D, atau membuat model serta animasi 3D menggunakan Blender, Cinema 4D, maupun Roblox Studio.",
      whatWeLookFor:
        "Punya ketertarikan di bidang visual, mau menerima masukan saat revisi, dan konsisten menyelesaikan aset sesuai jadwal. Karya latihan tetap diterima.",
    },
    {
      id: "media-konten",
      name: "Media & Konten",
      summary: "Perencanaan konten, admin medsos, copywriting, dan video editing",
      subDivisions: [
        "Content Planner",
        "Admin Media Sosial",
        "Copywriter",
        "Video Editor",
      ],
      tasks:
        "Menyusun kalender dan ide konten, mengelola jadwal unggahan akun media sosial resmi Cavallery, menulis caption dan materi komunikasi, serta mengedit video Reels/TikTok dan dokumentasi.",
      whatWeLookFor:
        "Peka terhadap tren fanbase, teliti dalam penulisan dan jadwal, serta terbuka belajar alur publikasi tim. Pemula yang rajin ngulik dipersilakan daftar.",
    },
    {
      id: "esports",
      name: "Esports",
      summary: "Pengelolaan tim, turnamen, dan media sosial esports",
      subDivisions: ["Admin Esports", "Media Sosial Esports"],
      tasks:
        "Mengelola tim game dan kegiatan mabar/turnamen komunitas esports Cavallery, serta mengelola publikasi dan interaksi di kanal media sosial khusus esports.",
      whatWeLookFor:
        "Aktif mengikuti komunitas game, bisa menjaga sportivitas, dan komunikatif saat mengatur jadwal mabar atau turnamen.",
    },
    {
      id: "web-it",
      name: "Web & IT",
      summary: "Pengembangan situs web dan dukungan teknis digital",
      subDivisions: ["Web Developer"],
      tasks:
        "Mengembangkan, memelihara, dan meningkatkan fitur situs web resmi Cavallery serta mendukung kebutuhan teknis digital komunitas.",
      whatWeLookFor:
        "Terbiasa ngulik web (HTML/CSS/JS/React/Next.js atau backend), mau belajar bersama tim, dan teliti menjaga kestabilan situs.",
    },
    {
      id: "usulan-sendiri",
      name: "Usulan sendiri",
      summary: "Punya ide peran lain? Ajukan di sini",
      subDivisions: ["Peran usulan sendiri (ditinjau tim)"],
      tasks:
        "Isi nama peran yang kamu usulkan, apa yang mau dikerjakan, dan manfaatnya untuk Cavallery. Tim akan meninjau dan memutuskan apakah peran tersebut dibuka.",
      whatWeLookFor:
        "Punya gagasan jelas tentang peran baru, alasan mengapa Cavallery membutuhkannya, dan kesiapan menjalankannya.",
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
      icon: "bx bx-edit-alt",
    },
    {
      stepNumber: 2,
      stageLabel: "Tahap 2 · Tim Cavallery",
      platform: "Tim Cavallery",
      title: "Seleksi administrasi",
      description: "Tim memeriksa kelengkapan dan jawaban form.",
      userAction: "Tunggu kabar lewat LINE",
      icon: "bx bx-search-alt",
    },
    {
      stepNumber: 3,
      stageLabel: "Tahap 3 · Discord",
      platform: "Discord",
      title: "Interview singkat",
      description: "Ngobrol soal divisi pilihanmu, santai saja.",
      userAction: "Siapkan Discord dan waktu luang",
      icon: "bx bx-headphone",
    },
    {
      stepNumber: 4,
      stageLabel: "Tahap 4 · Tim Cavallery",
      platform: "Tim Cavallery",
      title: "Evaluasi akhir",
      description: "Hasil interview dibahas bersama dengan ukuran yang sama.",
      userAction: "Tidak ada, tinggal tunggu",
      icon: "bx bx-check-double",
    },
    {
      stepNumber: 5,
      stageLabel: "Tahap 5 · LINE",
      platform: "LINE",
      title: "Pengumuman",
      description: "Yang diterima akan kami chat pribadi lewat LINE. Jadwalnya menyusul.",
      userAction:
        "Pantau chat LINE. Kalau diterima, di sana kami minta nomor WhatsApp-mu",
      icon: "bx bx-bell",
    },
    {
      stepNumber: 6,
      stageLabel: "Tahap 6 · Komunitas WhatsApp pengurus",
      platform: "Komunitas WhatsApp pengurus",
      title: "Onboarding",
      description: "Kenalan dengan tim, cara kerja, aturan main, dan tugas divisimu.",
      userAction:
        "Masuk komunitas, kenalan di Koordinasi Umum, lalu gabung grup divisimu",
      icon: "bx bx-rocket",
    },
  ],
  faqGroups: [
    {
      id: "sebelum-daftar",
      categoryTitle: "Sebelum Daftar",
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
            "Bisa. Pengecualiannya Koordinator Lapangan dan Dokumentasi Acara, yang wajib berdomisili di Jabodetabek karena sebagian besar event ada di sana.",
        },
        {
          question: "Apa saja yang perlu disiapkan?",
          answer:
            "LINE aktif (untuk dihubungi), Discord (interview singkat dan tempat ngobrol komunitas), dan kesediaan memberikan nomor WhatsApp kalau diterima. Kalau punya portofolio, siapkan linknya.",
        },
      ],
    },
    {
      id: "soal-divisi",
      categoryTitle: "Soal Divisi",
      items: [
        {
          question: "Boleh pilih dua divisi?",
          answer:
            "Boleh: satu divisi utama (wajib) dan satu divisi cadangan (opsional). Keduanya harus berbeda.",
        },
        {
          question: "Desainer Grafis itu untuk fanbase atau Esports?",
          answer:
            "Perannya satu, penempatannya dua. Di form kamu pilih mau ditempatkan di Fanbase atau Esports.",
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
      categoryTitle: "Mengisi Form",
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
      categoryTitle: "Setelah Daftar",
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
            "Hanya setelah kamu diterima, lewat chat pribadi di LINE, untuk memasukkanmu ke Komunitas WhatsApp pengurus. Form ini tidak meminta nomormu.",
        },
        {
          question: "Datanya dipakai buat apa?",
          answer:
            "Hanya untuk proses seleksi dan administrasi internal tim Cavallery. Akses data pendaftar dibatasi hanya untuk pewawancara dan pengurus inti.",
        },
      ],
    },
  ],
};
