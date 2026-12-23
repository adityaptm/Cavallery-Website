"use client";

import { useState } from "react";

const GUIDE_STEPS = [
  {
    title: "Pilih Periode & Nominal Kas",
    desc: "Tentukan bulan dan tahun kas yang ingin dibayar, lalu pilih nominal (Rp 15.000/bulan atau kelipatannya).",
  },
  {
    title: "Lakukan Pembayaran via QRIS",
    desc: "Scan kode QRIS yang tampil di halaman Bayar Kas menggunakan aplikasi e-wallet atau m-banking kamu.",
  },
  {
    title: "Unggah Bukti Pembayaran",
    desc: "Klik area upload, seret file (drag & drop), atau tempel screenshot (Ctrl+V). Format JPG, PNG, WebP, atau PDF maks. 5MB.",
  },
  {
    title: "Kirim & Tunggu Verifikasi Admin",
    desc: "Klik kirim konfirmasi. Status awal adalah Menunggu Verifikasi (maksimal 1x24 jam).",
  },
  {
    title: "Cek Status & E-Kwitansi",
    desc: "Buka tab Riwayat Status untuk melihat hasil: Diterima (bisa unduh E-Kwitansi) atau Ditolak (lihat alasan lalu klik Kirim Ulang).",
  },
];

export default function PanduanSingkatAccordion() {
  const [open, setOpen] = useState(false);

  return (
    <div
      style={{
        background: "#f7f1e8",
        border: "1px solid rgba(229, 120, 48, 0.35)",
        borderRadius: 14,
        overflow: "hidden",
        color: "#2a1f16",
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        style={{
          width: "100%",
          padding: "12px 16px",
          background: "transparent",
          border: "none",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer",
          color: "#9a3412",
          fontWeight: 800,
          fontSize: "0.88rem",
          textAlign: "left",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <i className="bx bx-help-circle" style={{ fontSize: "1.15rem", color: "#ea580c" }} />
          Panduan Singkat Cara Bayar &amp; Cek Kas
        </span>
        <i className={`bx ${open ? "bx-chevron-up" : "bx-chevron-down"}`} style={{ fontSize: "1.25rem" }} />
      </button>

      {open && (
        <div
          style={{
            padding: "0 16px 14px",
            borderTop: "1px dashed rgba(229, 120, 48, 0.3)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            paddingTop: 12,
          }}
        >
          {GUIDE_STEPS.map((st, idx) => (
            <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #ea580c, #dc2626)",
                  color: "#ffffff",
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  marginTop: 1,
                }}
              >
                {idx + 1}
              </span>
              <div style={{ fontSize: "0.8rem", lineHeight: 1.45, color: "#44403c" }}>
                <strong style={{ color: "#1c1917" }}>{st.title}:</strong> {st.desc}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
