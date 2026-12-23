"use client";

import { useState } from "react";
import { getKasBankConfig } from "@/lib/kasShared";

export default function BankTransferCard() {
  const bank = getKasBankConfig();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bank.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 14,
        padding: 20,
        background: "linear-gradient(160deg, rgba(247, 241, 232, 0.96) 0%, rgba(255, 248, 240, 0.96) 100%)",
        border: "1px solid rgba(229, 120, 48, 0.4)",
        borderRadius: 20,
        color: "#2a1f16",
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "linear-gradient(135deg, #ea580c, #dc2626)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.1rem",
              flexShrink: 0,
            }}
          >
            <i className="bx bxs-bank" />
          </span>
          <div>
            <div style={{ fontSize: "0.95rem", fontWeight: 800, color: "#9a3412", lineHeight: 1.2 }}>
              Transfer Antar Bank
            </div>
            <div style={{ fontSize: "0.74rem", color: "#785a46" }}>
              Alternatif pembayaran selain QRIS
            </div>
          </div>
        </div>

        <div
          style={{
            padding: "14px 16px",
            borderRadius: 14,
            background: "#ffffff",
            border: "1px solid rgba(180, 83, 9, 0.22)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#785a46", fontWeight: 700 }}>
              Nama Bank
            </div>
            <div style={{ fontSize: "0.98rem", fontWeight: 800, color: "#1c1917", marginTop: 2 }}>
              {bank.bankName}
            </div>
          </div>

          <div>
            <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#785a46", fontWeight: 700 }}>
              Nomor Rekening
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginTop: 4,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: "1.15rem",
                  fontWeight: 900,
                  letterSpacing: "0.06em",
                  color: "#c2410c",
                  wordBreak: "break-all",
                }}
              >
                {bank.accountNumber}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: copied ? "1px solid #16a34a" : "1px solid #ea580c",
                  background: copied ? "#16a34a" : "linear-gradient(135deg, #ea580c, #dc2626)",
                  color: "#ffffff",
                  fontSize: "0.78rem",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  minHeight: 36,
                  flexShrink: 0,
                }}
              >
                <i className={`bx ${copied ? "bx-check" : "bx-copy"}`} />
                {copied ? "Tersalin!" : "Salin"}
              </button>
            </div>
          </div>

          <div>
            <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#785a46", fontWeight: 700 }}>
              Nama Pemilik Rekening
            </div>
            <div style={{ fontSize: "0.94rem", fontWeight: 700, color: "#1c1917", marginTop: 2 }}>
              a.n. {bank.accountOwner}
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          fontSize: "0.78rem",
          color: "#785a46",
          lineHeight: 1.45,
          background: "rgba(234, 88, 12, 0.08)",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px dashed rgba(234, 88, 12, 0.35)",
          display: "flex",
          alignItems: "flex-start",
          gap: 8,
        }}
      >
        <i className="bx bx-time-five" style={{ color: "#ea580c", fontSize: "1.05rem", marginTop: 1, flexShrink: 0 }} />
        <span>
          <strong>Konfirmasi pembayaran maksimal 1x24 jam.</strong> Simpan dan unggah bukti transfer di bawah ini setelah membayar.
        </span>
      </div>
    </div>
  );
}
