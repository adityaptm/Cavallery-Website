"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_LANG, LANG_OPTIONS, isUntranslatedPath, type Lang } from "@/i18n/config";
import { chooseLang, readDocumentLang } from "@/i18n/store";
import styles from "./LanguageSwitch.module.css";

/** Pilihan pengunjung dibaca dari <html data-lang>, bukan dari kamus yang sedang dimuat. */
function useSelectedLang() {
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  useEffect(() => {
    const sync = () => setLang(readDocumentLang());
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
    return () => obs.disconnect();
  }, []);
  return lang;
}

/** Tombol di header. Di layar HP digantikan `LanguageRow` di dalam menu. */
export default function LanguageSwitch() {
  const pathname = usePathname() || "/";
  const lang = useSelectedLang();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const items = rootRef.current?.querySelectorAll<HTMLButtonElement>("[role='menuitemradio']");
    items?.[LANG_OPTIONS.findIndex((o) => o.code === readDocumentLang())]?.focus({ preventScroll: true });

    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  if (isUntranslatedPath(pathname)) return null;

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key === "Tab") {
      setOpen(false);
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("[role='menuitemradio']"));
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(at + step + items.length) % items.length]?.focus();
  };

  const current = LANG_OPTIONS.find((o) => o.code === lang) ?? LANG_OPTIONS[0];

  return (
    <div className={styles.root} ref={rootRef} data-open={open ? "true" : "false"} translate="no">
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Bahasa / Language / 言語: ${current.name}`}
        onClick={() => setOpen((v) => !v)}
      >
        {current.short}
      </button>

      <div
        id={menuId}
        className={styles.menu}
        role="menu"
        aria-label="Bahasa / Language / 言語"
        aria-hidden={open ? undefined : true}
        onKeyDown={onMenuKey}
      >
        {LANG_OPTIONS.map((o) => (
          <button
            key={o.code}
            type="button"
            role="menuitemradio"
            aria-checked={o.code === lang}
            tabIndex={open ? 0 : -1}
            lang={o.code}
            className={styles.option}
            onClick={() => {
              chooseLang(o.code);
              close();
            }}
          >
            <span className={styles.code}>{o.short}</span>
            <span className={styles.name}>{o.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Tiga pilihan sejajar untuk menu seluler, tempat header sudah tidak muat. */
export function LanguageRow({ visible }: { visible: boolean }) {
  const pathname = usePathname() || "/";
  const lang = useSelectedLang();
  if (isUntranslatedPath(pathname)) return null;

  return (
    <div className={styles.row} role="group" aria-label="Bahasa / Language / 言語" translate="no" data-ov-foot>
      {LANG_OPTIONS.map((o) => (
        <button
          key={o.code}
          type="button"
          lang={o.code}
          aria-label={o.name}
          aria-pressed={o.code === lang}
          tabIndex={visible ? 0 : -1}
          className={styles.rowOption}
          onClick={() => chooseLang(o.code)}
        >
          {o.short}
        </button>
      ))}
    </div>
  );
}
