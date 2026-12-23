"use client";

import Link from "next/link";
import KnightSvg from "@/components/chess/KnightSvg";
import ThemeToggle from "@/components/ThemeToggle";

interface MemberShellHeaderProps {
  memberName: string;
  onOpenKta: () => void;
}

export default function MemberShellHeader({
  memberName,
  onOpenKta,
}: MemberShellHeaderProps) {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 900,
        width: "100%",
        height: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 clamp(14px, 3vw, 28px)",
        background: "var(--km-header-bg, rgba(247, 241, 232, 0.92))",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--km-border, rgba(168, 74, 0, 0.2))",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <span
          style={{
            width: 28,
            height: 28,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--km-accent-text, #a84a00)",
            flexShrink: 0,
          }}
        >
          <KnightSvg size={22} />
        </span>
        <span
          style={{
            fontFamily: "var(--font-cinzel), 'Cinzel', serif",
            fontWeight: 900,
            fontSize: "clamp(1rem, 2.5vw, 1.25rem)",
            letterSpacing: "0.06em",
            color: "var(--km-text, #2a170b)",
            whiteSpace: "nowrap",
          }}
        >
          CAVALLERY KAS
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
        <Link
          href="/"
          className="km-desktop-only"
          style={{
            fontSize: "0.85rem",
            fontWeight: 600,
            color: "var(--km-accent-text, #a84a00)",
            textDecoration: "underline",
            textUnderlineOffset: 3,
            whiteSpace: "nowrap",
          }}
        >
          Kembali ke situs
        </Link>
        <span
          className="km-desktop-only"
          style={{
            fontSize: "0.85rem",
            fontWeight: 600,
            color: "var(--km-text-muted, #5d4030)",
            maxWidth: 160,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {memberName}
        </span>

        <button
          type="button"
          onClick={onOpenKta}
          className="km-mobile-only"
          style={{
            padding: "7px 14px",
            borderRadius: 10,
            border: "1px solid var(--km-border-strong, rgba(168, 74, 0, 0.45))",
            background: "var(--km-panel-solid, #ffffff)",
            color: "var(--km-text, #2a170b)",
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          KTA Digital
        </button>

        <ThemeToggle />
      </div>
    </header>
  );
}
