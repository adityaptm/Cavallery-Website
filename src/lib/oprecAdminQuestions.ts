export interface OprecQuestionItem {
  field_key: string;
  label: string;
  type: "textarea" | "text" | "select" | "url";
  placeholder?: string;
  is_required: boolean;
}

export interface OprecDivisionSpec {
  id: string;
  label: string;
  shortDesc: string;
  questions: OprecQuestionItem[];
}

export const OPREC_GENERAL_QUESTIONS: OprecQuestionItem[] = [
  {
    field_key: "oprec26_umum_motivasi",
    label: "Apa alasan dan motivasi kamu ingin bergabung menjadi bagian dari admin Cavallery?",
    type: "textarea",
    placeholder: "Tulis jawaban kamu di sini...",
    is_required: true,
  },
  {
    field_key: "oprec26_umum_pengalaman_fanbase",
    label: "Apakah sebelumnya kamu pernah ikut dalam bagian menjadi admin di fanbase lain?",
    type: "textarea",
    placeholder: "Kalau pernah, sebutin fanbase & perannya ya. Kalau belum, tulis 'Belum pernah'.",
    is_required: true,
  },
  {
    field_key: "oprec26_umum_tanggung_jawab",
    label: "Menurut kamu, apa saja tanggung jawab yang harus dimiliki oleh seorang admin fanbase?",
    type: "textarea",
    placeholder: "Tulis menurut pendapat kamu...",
    is_required: true,
  },
  {
    field_key: "oprec26_umum_bagi_waktu",
    label: "Bagaimana cara kamu membagi waktu antara kesibukan pribadi dengan tanggung jawab di Cavallery?",
    type: "textarea",
    placeholder: "Misalnya kuliah/kerja pagi, aktif sore-malam...",
    is_required: true,
  },
  {
    field_key: "oprec26_umum_kontribusi",
    label: "Menurut kamu, apa yang bisa kamu berikan atau kontribusikan untuk Cavallery ke depannya?",
    type: "textarea",
    placeholder: "Tulis jawaban kamu di sini...",
    is_required: true,
  },
];

export const OPREC_ADMIN_DIVISIONS: OprecDivisionSpec[] = [
  {
    id: "Koordinator Lapangan (Korlap)",
    label: "Koordinator Lapangan (Korlap)",
    shortDesc: "Mengkoordinasi kegiatan offline, project fanbase, dan kebutuhan lapangan.",
    questions: [
      {
        field_key: "oprec26_korlap_alasan",
        label: "Apa alasan kamu tertarik untuk menjadi Korlap Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_korlap_pengalaman",
        label: "Apakah kamu pernah menjadi koordinator atau ikut mengurus suatu acara sebelumnya? Kalau pernah, boleh ceritakan sedikit.",
        type: "textarea",
        placeholder: "Ceritakan singkat pengalamanmu (atau tulis belum pernah)...",
        is_required: true,
      },
      {
        field_key: "oprec26_korlap_perhatian",
        label: "Menurut kamu, apa saja yang perlu diperhatikan ketika mengurus sebuah project atau kegiatan fanbase?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_korlap_kesiapan",
        label: "Seberapa siap kamu untuk terlibat langsung dalam kegiatan offline Cavallery, termasuk ketika membutuhkan waktu dan tenaga lebih?",
        type: "textarea",
        placeholder: "Tulis kesiapan kamu...",
        is_required: true,
      },
    ],
  },
  {
    id: "Social Media (Content Planner)",
    label: "Social Media (Content Planner)",
    shortDesc: "Merencanakan konten, menjaga keaktifan akun, dan mengikuti tren media sosial.",
    questions: [
      {
        field_key: "oprec26_socmed_alasan",
        label: "Apa alasan kamu tertarik menjadi bagian dari tim Social Media Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_socmed_pengalaman",
        label: "Apakah kamu pernah mengelola akun sosial media sebelumnya? Kalau pernah, boleh ceritakan sedikit.",
        type: "textarea",
        placeholder: "Ceritakan singkat pengalamanmu (atau tulis belum pernah)...",
        is_required: true,
      },
      {
        field_key: "oprec26_socmed_identitas",
        label: "Menurut kamu, konten seperti apa yang cocok dengan karakter dan identitas Cavallery?",
        type: "textarea",
        placeholder: "Tulis ide/pendapat kamu...",
        is_required: true,
      },
      {
        field_key: "oprec26_socmed_ide_tren",
        label: "Bagaimana cara kamu mencari ide dan memanfaatkan tren agar konten Cavallery tetap menarik dan relevan?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_socmed_engagement",
        label: "Kalau engagement konten sedang menurun atau akun mulai kurang aktif, apa yang akan kamu lakukan untuk mengatasinya?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
    ],
  },
  {
    id: "Designer",
    label: "Designer",
    shortDesc: "Membuat desain grafis, poster, dan aset visual resmi Cavallery.",
    questions: [
      {
        field_key: "oprec26_design_alasan",
        label: "Apa alasan kamu tertarik menjadi Designer Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_design_pengalaman",
        label: "Apakah kamu punya pengalaman di bidang desain grafis? Kalau ada, boleh ceritakan atau lampirkan hasil desain yang pernah kamu buat.",
        type: "textarea",
        placeholder: "Ceritakan pengalamanmu atau tempel link hasil desain...",
        is_required: true,
      },
      {
        field_key: "oprec26_design_tools",
        label: "Tools atau aplikasi desain apa saja yang biasa kamu gunakan?",
        type: "text",
        placeholder: "Misal: Photoshop, Illustrator, Figma, Canva",
        is_required: true,
      },
      {
        field_key: "oprec26_design_brief",
        label: "Kalau diberikan brief atau referensi desain, bagaimana cara kamu mengembangkannya agar sesuai dengan identitas visual Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_design_waktu_revisi",
        label: "Bagaimana cara kamu mengatur waktu pengerjaan dan menyikapi revisi dari admin lainnya?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
    ],
  },
  {
    id: "Designer Esport",
    label: "Designer Esport",
    shortDesc: "Membuat poster pertandingan, roster, player card, dan aset visual tim esport.",
    questions: [
      {
        field_key: "oprec26_desport_alasan",
        label: "Apa alasan kamu tertarik menjadi Designer Esport Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_desport_pengalaman",
        label: "Apakah kamu punya pengalaman di bidang desain grafis? Kalau ada, boleh ceritakan atau lampirkan hasil desain yang pernah kamu buat.",
        type: "textarea",
        placeholder: "Ceritakan pengalamanmu atau tempel link hasil desain...",
        is_required: true,
      },
      {
        field_key: "oprec26_desport_tools",
        label: "Tools atau aplikasi desain apa saja yang biasa kamu gunakan?",
        type: "text",
        placeholder: "Misal: Photoshop, Illustrator, Figma, After Effects",
        is_required: true,
      },
      {
        field_key: "oprec26_desport_kenal_esport",
        label: "Seberapa jauh kamu mengenal dunia esport, dan apakah kamu pernah membuat desain seperti poster pertandingan, roster, player card, atau poster turnamen?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_desport_aset_visual",
        label: "Kalau diminta membuat aset visual untuk tim esport Cavallery, bagaimana cara kamu membuat desain yang menarik, punya nuansa kompetitif, dan tetap memiliki identitas Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
    ],
  },
  {
    id: "Admin Esport",
    label: "Admin Esport",
    shortDesc: "Mengelola tim, komunitas, mabar, dan turnamen esport Cavallery.",
    questions: [
      {
        field_key: "oprec26_aesport_alasan",
        label: "Apa alasan kamu tertarik menjadi Admin Esport Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_aesport_kenal_game",
        label: "Seberapa jauh kamu mengenal dunia esport (dalam ruang lingkup fanbase)? Game apa saja yang biasa kamu mainkan atau ikuti perkembangannya?",
        type: "textarea",
        placeholder: "Misal: MLBB, Valorant, PUBG Mobile, dll.",
        is_required: true,
      },
      {
        field_key: "oprec26_aesport_pengalaman",
        label: "Apakah kamu pernah ikut komunitas esport, mengurus tim game, atau terlibat dalam turnamen sebelumnya?",
        type: "textarea",
        placeholder: "Ceritakan singkat (atau tulis belum pernah)...",
        is_required: true,
      },
      {
        field_key: "oprec26_aesport_perkembangan",
        label: "Menurut kamu, apa yang bisa dilakukan agar tim esport Cavallery semakin aktif dan berkembang?",
        type: "textarea",
        placeholder: "Tulis ide atau saran kamu...",
        is_required: true,
      },
    ],
  },
  {
    id: "Video Editor",
    label: "Video Editor",
    shortDesc: "Mengedit konten video TikTok, Instagram Reels, dan dokumentasi Cavallery.",
    questions: [
      {
        field_key: "oprec26_video_alasan",
        label: "Apa alasan kamu tertarik menjadi Video Editor Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_video_pengalaman",
        label: "Apakah kamu pernah mengedit video untuk kebutuhan media sosial atau keperluan lainnya? Kalau pernah, boleh ceritakan atau lampirkan hasil editing mu.",
        type: "textarea",
        placeholder: "Ceritakan pengalamanmu atau tempel link video...",
        is_required: true,
      },
      {
        field_key: "oprec26_video_software",
        label: "Aplikasi atau software editing apa yang biasa kamu gunakan?",
        type: "text",
        placeholder: "Misal: CapCut, Premiere Pro, After Effects, DaVinci",
        is_required: true,
      },
      {
        field_key: "oprec26_video_menarik",
        label: "Menurut kamu, apa yang membuat sebuah video menarik untuk ditonton, khususnya untuk konten TikTok dan Instagram Reels?",
        type: "textarea",
        placeholder: "Tulis jawaban kamu di sini...",
        is_required: true,
      },
    ],
  },
  {
    id: "Humas & Moderator",
    label: "Humas & Moderator",
    shortDesc: "Menjaga komunikasi eksternal fanbase serta ketertiban grup komunitas.",
    questions: [
      {
        field_key: "oprec26_komunitas_alasan",
        label: "Apa alasan Anda tertarik bergabung di divisi Komunitas (Humas / Moderator) Cavallery?",
        type: "textarea",
        placeholder: "Tulis jawaban Anda di sini...",
        is_required: true,
      },
      {
        field_key: "oprec26_komunitas_pengalaman",
        label: "Apakah Anda pernah menjadi humas, moderator grup, atau admin komunitas sebelumnya?",
        type: "textarea",
        placeholder: "Ceritakan singkat pengalaman Anda (atau tulis belum pernah)...",
        is_required: true,
      },
      {
        field_key: "oprec26_komunitas_konflik",
        label: "Bagaimana sikap Anda apabila terjadi perselisihan atau pelanggaran aturan di dalam grup komunitas?",
        type: "textarea",
        placeholder: "Tulis pendekatan yang akan Anda lakukan...",
        is_required: true,
      },
    ],
  },
  {
    id: "Usulan Sendiri",
    label: "Usulan Sendiri",
    shortDesc: "Mengajukan ide peran khusus di luar daftar divisi yang tersedia.",
    questions: [
      {
        field_key: "oprec26_usulan_peran",
        label: "Peran atau posisi apa yang ingin Anda usulkan untuk Cavallery?",
        type: "text",
        placeholder: "Tuliskan nama peran yang Anda usulkan...",
        is_required: true,
      },
      {
        field_key: "oprec26_usulan_tugas",
        label: "Apa saja ruang lingkup tugas yang akan Anda kerjakan pada peran tersebut?",
        type: "textarea",
        placeholder: "Uraikan tugas dan rencana kerja Anda...",
        is_required: true,
      },
      {
        field_key: "oprec26_usulan_manfaat",
        label: "Menurut Anda, apa manfaat peran tersebut bagi perkembangan komunitas Cavallery?",
        type: "textarea",
        placeholder: "Jelaskan kontribusi peran tersebut...",
        is_required: true,
      },
    ],
  },
];
