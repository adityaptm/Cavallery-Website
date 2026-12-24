"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_LANG, LANG_STORAGE_KEY, isLang, type Lang } from "./config";
import { createTranslate, type Dict, type Translate } from "./translator";

/** Kamus dipecah supaya halaman hanya mengunduh yang dipakai. */
const LOADERS = {
  common: () => import("./dict/common"),
  pages: () => import("./dict/pages"),
  member: () => import("./dict/member"),
  stories: () => import("./dict/stories"),
  hundred: () => import("./dict/hundred-show"),
};
type DictName = keyof typeof LOADERS;

const MEMBER_ROUTES = /^\/(join|recruitment|helpdesk|nomor-anggota|v)(\/|$)/;
const STORY_ROUTES =
  /^\/(2026|request-hour-2026|kaleidoskop|erine-in-etherland|caterine17th|ssk|the-wayfinder|undangan)(\/|$)/;

const dictsFor = (pathname: string): DictName[] => {
  const names: DictName[] = ["common", "pages"];
  if (MEMBER_ROUTES.test(pathname)) names.push("member");
  if (STORY_ROUTES.test(pathname)) names.push("stories");
  if (/^\/erine100show(\/|$)/.test(pathname)) names.push("hundred");
  return names;
};

interface State {
  lang: Lang;
  translate: Translate | null;
}

let state: State = { lang: DEFAULT_LANG, translate: null };
const listeners = new Set<() => void>();
const loaded = new Map<DictName, Dict>();
let activeKey = "";

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Pilihan yang sedang berlaku, ditentukan LANG_BOOT_SCRIPT atau tombol bahasa. */
export const readDocumentLang = (): Lang => {
  const v = document.documentElement.getAttribute("data-lang");
  return isLang(v) ? v : DEFAULT_LANG;
};

/** Muat kamus untuk halaman ini, lalu aktifkan bahasanya. */
export async function activate(lang: Lang, pathname: string) {
  const names = lang === DEFAULT_LANG ? [] : dictsFor(pathname);
  const key = `${lang}:${names.join()}`;
  if (key === activeKey) return;
  activeKey = key;

  const missing = names.filter((n) => !loaded.has(n));
  await Promise.all(missing.map(async (n) => loaded.set(n, (await LOADERS[n]()).default)));
  if (activeKey !== key) return; // bahasa atau halaman keburu berganti

  setState({
    lang,
    translate: names.length ? createTranslate(names.map((n) => loaded.get(n)!), lang) : null,
  });
}

/** Lupakan aktivasi terakhir supaya percobaan berikutnya tidak dilewati. */
export const resetActivation = () => {
  activeKey = "";
};

export function chooseLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    /* mode privat: pilihan berlaku sampai halaman ditutup */
  }
  document.documentElement.setAttribute("data-lang", lang);
}

export const useI18nState = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );

/** Untuk komponen yang harus menerima teks sudah diterjemahkan (mis. SplitWords). */
export function useT() {
  const { translate } = useI18nState();
  return useCallback((text: string) => translate?.(text) ?? text, [translate]);
}
