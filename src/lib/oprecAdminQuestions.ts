export interface OprecQuestionItem {
  field_key: string;
  label: string;
  type: "textarea" | "text" | "select" | "radio" | "checkbox" | "number" | "url";
  placeholder?: string;
  help_text?: string;
  is_required: boolean;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
  };
}

export const OPREC_ROLE_OPTIONS: string[] = [
  "Koordinator Lapangan",
  "Dokumentasi Acara",
  "Humas",
  "Desainer Grafis",
  "Ilustrator 2D",
  "3D Modeler & Animator",
  "Content Planner",
  "Admin Media Sosial",
  "Copywriter",
  "Video Editor",
  "Admin Esports",
  "Media Sosial Esports",
  "Web Developer",
  "Usulan sendiri",
];

export const FIELD_ROLE_NAMES = new Set([
  "Koordinator Lapangan",
  "Dokumentasi Acara",
]);

export const OPREC_AGREEMENT_OPTIONS: string[] = [
  "Saya bersedia mengikuti aturan, menjaga privasi internal, dan menjalankan tugas.",
  "Saya punya LINE aktif dan bersedia dihubungi lewat sana.",
  "Saya punya Discord dan bersedia ikut interview singkat di sana.",
  "Saya setuju data ini dipakai untuk proses seleksi.",
];

export const OPREC_PERSONAL_QUESTIONS: OprecQuestionItem[] = [
  {
    field_key: "oprec26_nama_lengkap",
    label: "Nama lengkap",
    type: "text",
    placeholder: "Nama lengkap sesuai identitas",
    is_required: true,
  },
  {
    field_key: "oprec26_nama_panggilan",
    label: "Nama panggilan",
    type: "text",
    placeholder: "Nama yang biasa dipanggil",
    is_required: true,
  },
  {
    field_key: "oprec26_usia",
    label: "Usia",
    type: "number",
    placeholder: "Contoh: 20",
    is_required: true,
    validation: { min: 10, max: 80 },
  },
  {
    field_key: "oprec26_kota_domisili",
    label: "Kota domisili",
    type: "text",
    placeholder: "Contoh: Jakarta Selatan",
    is_required: true,
  },
  {
    field_key: "oprec26_id_line",
    label: "ID LINE aktif",
    type: "text",
    placeholder: "Masukkan ID LINE kamu",
    help_text: "Hasil seleksi dihubungi lewat sini.",
    is_required: true,
  },
  {
    field_key: "oprec26_wa_bersedia",
    label: "Nomor WhatsApp",
    type: "checkbox",
    help_text: "Grup pengurus ada di Komunitas WhatsApp.",
    is_required: true,
    options: [
      "Saya bersedia memberikan nomor WhatsApp jika diterima setelah interview.",
    ],
  },
  {
    field_key: "oprec26_discord",
    label: "Username Discord",
    type: "text",
    placeholder: "Contoh: username atau username#1234",
    help_text: "Untuk interview singkat, sekaligus tempat komunitas ngobrol.",
    is_required: true,
  },
  {
    field_key: "oprec26_sosmed_ngidol",
    label: "Akun sosmed ngidol yang paling aktif",
    type: "text",
    placeholder: "Contoh: @akun_x atau tulis tidak punya",
    help_text:
      'Misalnya akun X. Biar kami bisa kenal kamu lebih dekat: cara berinteraksi dan keseruanmu di komunitas. Follower sedikit gapapa. Kalau tidak punya, tulis "tidak punya".',
    is_required: true,
  },
];

export const OPREC_GENERAL_QUESTIONS: OprecQuestionItem[] = [
  {
    field_key: "oprec26_umum_motivasi",
    label: "Kenapa mau jadi admin Cavallery, dan apa yang ingin kamu bawa?",
    type: "textarea",
    placeholder: "Ceritakan alasan serta hal yang ingin kamu kontribusikan (minimal 50 karakter)...",
    is_required: true,
    validation: { min: 50 },
  },
  {
    field_key: "oprec26_umum_pengalaman",
    label: "Pernah jadi pengurus fanbase, komunitas, atau organisasi?",
    type: "textarea",
    placeholder: "Sebutkan nama komunitas dan peranmu jika pernah...",
    help_text: "Kalau belum, lewati saja.",
    is_required: false,
  },
  {
    field_key: "oprec26_umum_kasus_tugas",
    label: "Kamu sudah menyanggupi tugas untuk besok, tapi mendadak ada urusan. Apa yang kamu lakukan?",
    type: "textarea",
    placeholder: "Jelaskan langkah yang akan kamu ambil...",
    is_required: true,
  },
  {
    field_key: "oprec26_umum_kasus_tolak",
    label: "Idemu ditolak mayoritas tim, padahal kamu yakin itu lebih baik. Kamu gimana?",
    type: "textarea",
    placeholder: "Jelaskan sikap dan reaksimu...",
    is_required: true,
  },
  {
    field_key: "oprec26_umum_jam_aktif",
    label: "Biasanya kamu bisa aktif kapan?",
    type: "checkbox",
    is_required: true,
    options: ["Pagi", "Siang", "Sore", "Malam", "Akhir pekan"],
  },
  {
    field_key: "oprec26_umum_waktu_minggu",
    label: "Perkiraan waktu untuk Cavallery per minggu",
    type: "radio",
    is_required: true,
    options: ["Di bawah 3 jam", "3–7 jam", "8–14 jam", "15 jam ke atas"],
  },
];

export const OPREC_DIVISION_QUESTIONS: OprecQuestionItem[] = [
  {
    field_key: "oprec26_divisi",
    label: "Divisi utama",
    type: "select",
    is_required: true,
    options: OPREC_ROLE_OPTIONS,
  },
  {
    field_key: "oprec26_penempatan_desgraf",
    label: "Penempatan Desainer Grafis",
    type: "radio",
    is_required: false,
    options: ["Fanbase", "Esports"],
  },
  {
    field_key: "oprec26_usulan_peran",
    label: "Nama peran atau divisi yang kamu usulkan",
    type: "text",
    placeholder: "Tuliskan nama peran usulanmu",
    is_required: false,
  },
  {
    field_key: "oprec26_usulan_manfaat",
    label: "Apa yang mau kamu kerjakan, dan apa manfaatnya buat Cavallery?",
    type: "textarea",
    placeholder: "Jelaskan tugas serta manfaatnya bagi Cavallery...",
    is_required: false,
  },
  {
    field_key: "oprec26_divisi_cadangan",
    label: "Divisi cadangan",
    type: "select",
    help_text: "Harus beda dari divisi utama.",
    is_required: false,
    options: OPREC_ROLE_OPTIONS,
  },
  {
    field_key: "oprec26_alasan_divisi",
    label: "Kenapa divisi itu?",
    type: "textarea",
    placeholder: "Jelaskan alasanmu memilih divisi tersebut...",
    is_required: true,
  },
  {
    field_key: "oprec26_domisili_jabodetabek",
    label: "Apakah kamu berdomisili di Jabodetabek?",
    type: "radio",
    help_text: "Wajib untuk peran lapangan.",
    is_required: false,
    options: ["Ya", "Tidak"],
  },
  {
    field_key: "oprec26_kesiapan_offline",
    label: "Siap terlibat langsung di kegiatan offline, termasuk kalau butuh waktu dan tenaga lebih?",
    type: "radio",
    is_required: false,
    options: ["Siap", "Tergantung jadwal", "Belum bisa"],
  },
  {
    field_key: "oprec26_portofolio",
    label: "Link portofolio",
    type: "url",
    placeholder: "https://drive.google.com/... atau https://behance.net/...",
    help_text: "Opsional. Pastikan link bisa dibuka.",
    is_required: false,
  },
  {
    field_key: "oprec26_persetujuan",
    label: "Persetujuan",
    type: "checkbox",
    is_required: true,
    options: OPREC_AGREEMENT_OPTIONS,
  },
];
