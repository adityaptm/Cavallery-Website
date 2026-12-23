"use client";

import { useState } from "react";
import Link from "next/link";

interface MemberMobileNavProps {
  activeTab: string;
  isAnggota: boolean;
  hasPin: boolean;
  onSelectTab: (tab: any) => void;
  onOpenPin: () => void;
  onLogout: () => void;
}

export default function MemberMobileNav({
  activeTab,
  isAnggota,
  hasPin,
  onSelectTab,
  onOpenPin,
  onLogout,
}: MemberMobileNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isKasActive = activeTab === "bayar" || activeTab === "riwayat";
  const isMoreActive =
    activeTab === "daftar" || activeTab === "kritik" || activeTab === "keaktifan";

  const mainItems = [
    { key: "riwayat", label: "Kas", icon: "bx-wallet", active: isKasActive },
    { key: "kupon", label: "Reward", icon: "bx-gift", active: activeTab === "kupon" },
    { key: "donasi", label: "Donasi", icon: "bx-heart", active: activeTab === "donasi" },
    { key: "war", label: "War tiket", icon: "bx-purchase-tag", active: activeTab === "war" },
  ];

  return (
    <>
      <nav
        aria-label="Navigasi member"
        className="km-mobile-bottom-nav"
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 880,
          background: "var(--km-panel-solid, #ffffff)",
          borderTop: "1px solid var(--km-border, rgba(168, 74, 0, 0.25))",
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          padding: "6px 4px calc(8px + env(safe-area-inset-bottom, 0px))",
          boxShadow: "0 -6px 24px rgba(0, 0, 0, 0.12)",
        }}
      >
        {mainItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onSelectTab(item.key);
            }}
            style={{
              background: "transparent",
              border: "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 3,
              padding: "6px 2px",
              cursor: "pointer",
              color: item.active ? "var(--km-accent-text, #a84a00)" : "var(--km-text-muted, #6b5344)",
              fontWeight: item.active ? 800 : 600,
              fontSize: "0.7rem",
            }}
          >
            <i className={`bx ${item.icon}`} style={{ fontSize: "1.28rem" }} />
            <span>{item.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          style={{
            background: "transparent",
            border: "none",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 3,
            padding: "6px 2px",
            cursor: "pointer",
            color: isMoreActive || drawerOpen ? "var(--km-accent-text, #a84a00)" : "var(--km-text-muted, #6b5344)",
            fontWeight: isMoreActive || drawerOpen ? 800 : 600,
            fontSize: "0.7rem",
          }}
        >
          <i className={`bx ${drawerOpen ? "bx-x" : "bx-grid-alt"}`} style={{ fontSize: "1.28rem" }} />
          <span>Lainnya</span>
        </button>
      </nav>

      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 920,
            background: "rgba(0, 0, 0, 0.55)",
            display: "flex",
            alignItems: "flex-end",
            backdropFilter: "blur(3px)",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              background: "var(--km-panel-solid, #ffffff)",
              borderTop: "1.5px solid var(--km-border-strong, rgba(168, 74, 0, 0.4))",
              borderRadius: "20px 20px 0 0",
              padding: "16px 18px calc(22px + env(safe-area-inset-bottom, 0px))",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              color: "var(--km-text, #2a170b)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <strong style={{ fontFamily: "var(--font-cinzel), 'Cinzel', serif", fontSize: "1rem" }}>
                Menu Lainnya
              </strong>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  fontSize: "1.5rem",
                  color: "var(--km-text-muted)",
                  cursor: "pointer",
                }}
              >
                <i className="bx bx-x" />
              </button>
            </div>

            {isAnggota && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onSelectTab("daftar");
                }}
                style={drawerItemStyle}
              >
                <i className="bx bx-user-plus" /> Daftar tim
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onSelectTab("kritik");
              }}
              style={drawerItemStyle}
            >
              <i className="bx bx-message-rounded-dots" /> Kritik &amp; saran
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onSelectTab("keaktifan");
              }}
              style={drawerItemStyle}
            >
              <i className="bx bx-star" /> Divisi favorit
            </button>

            {isAnggota && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenPin();
                }}
                style={drawerItemStyle}
              >
                <i className="bx bx-key" /> PIN login ({hasPin ? "aktif" : "belum diatur"})
              </button>
            )}

            <Link
              href="/"
              onClick={() => setDrawerOpen(false)}
              style={{ ...drawerItemStyle, textDecoration: "none" }}
            >
              <i className="bx bx-home-alt" /> Kembali ke situs
            </Link>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onLogout();
              }}
              style={{
                ...drawerItemStyle,
                color: "#dc2626",
                borderColor: "rgba(220, 38, 38, 0.35)",
              }}
            >
              <i className="bx bx-log-out" /> Keluar akun
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const drawerItemStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 12,
  border: "1px solid var(--km-border, rgba(168, 74, 0, 0.2))",
  background: "transparent",
  color: "var(--km-text, #2a170b)",
  fontSize: "0.92rem",
  fontWeight: 600,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: 10,
  textAlign: "left",
};
