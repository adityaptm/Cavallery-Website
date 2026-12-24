"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_LANG, LANG_BOOT_SCRIPT, isUntranslatedPath } from "./config";
import { restoreSource, startTranslation } from "./dom";
import { activate, readDocumentLang, resetActivation, useI18nState } from "./store";

/** Anton dan Plus Jakarta Sans tidak punya aksara Jepang; dimuat hanya saat perlu. */
const JA_FONTS =
  "https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Noto+Sans+JP:wght@400..800&display=swap";

function loadJapaneseFonts() {
  if (document.getElementById("cv-ja-fonts")) return;
  const link = document.createElement("link");
  link.id = "cv-ja-fonts";
  link.rel = "stylesheet";
  link.href = JA_FONTS;
  document.head.appendChild(link);
}

/** Halaman 404 digambar ulang di browser, jadi script di <head> tidak ikut berjalan. */
function ensureBooted() {
  if (document.documentElement.hasAttribute("data-lang")) return;
  const script = document.createElement("script");
  script.textContent = LANG_BOOT_SCRIPT;
  document.head.appendChild(script);
  script.remove();
}

const reveal = () => document.documentElement.removeAttribute("data-lang-pending");

/** Menyambungkan pilihan bahasa ke halaman. Dipasang sekali di root layout. */
export default function LanguageRuntime() {
  const pathname = usePathname() || "/";
  const { translate } = useI18nState();

  // Muat bahasa sesuai <html data-lang>, termasuk saat tombol bahasa mengubahnya.
  useEffect(() => {
    ensureBooted();
    const sync = () => {
      const lang = isUntranslatedPath(pathname) ? DEFAULT_LANG : readDocumentLang();
      document.documentElement.lang = lang;
      if (lang === "ja") loadJapaneseFonts();
      if (lang === DEFAULT_LANG) reveal();
      activate(lang, pathname).catch(() => {
        resetActivation();
        reveal(); // kamus gagal dimuat: tampilkan teks aslinya
      });
    };
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
    return () => obs.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!translate) return;
    const stop = startTranslation(translate);
    reveal();
    return () => {
      stop();
      restoreSource();
    };
  }, [translate]);

  return null;
}
