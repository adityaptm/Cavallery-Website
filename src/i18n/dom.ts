import type { Translate } from "./translator";

/**
 * Memasang terjemahan langsung ke teks halaman.
 *
 * Yang diubah hanya isi text node dan beberapa atribut (placeholder, title,
 * aria-label, alt). Struktur DOM tidak disentuh, jadi React, GSAP, dan Framer
 * Motion tetap bekerja seperti biasa. Teks asli disimpan per node, sehingga
 * ganti bahasa atau kembali ke Indonesia tidak perlu memuat ulang halaman.
 *
 * Kecualikan bagian tertentu dengan atribut `translate="no"`. Komponen yang
 * menerjemahkan teksnya sendiri (SplitWords) memakai `data-i18n-skip`.
 */
const SKIP =
  'script,style,noscript,textarea,code,pre,iframe,[translate="no"],[data-i18n-skip],[contenteditable="true"]';
const ATTRS = ["placeholder", "title", "aria-label", "alt"] as const;

interface Rec {
  src: string;
  out: string;
}

const textRecs = new WeakMap<Text, Rec>();
const attrRecs = new WeakMap<Element, Partial<Record<string, Rec>>>();

const sourceOf = (rec: Rec | undefined, current: string) => (rec && rec.out === current ? rec.src : current);

function writeText(node: Text, src: string, out: string) {
  textRecs.set(node, { src, out });
  if (node.data !== out) node.data = out;
}

/** Terjemahkan teks tapi pertahankan spasi di tepinya. */
function translateKeepingEdges(src: string, t: Translate): string | null {
  const out = t(src);
  if (out === null) return null;
  const lead = /^\s*/.exec(src)![0];
  const tail = /\s*$/.exec(src)![0];
  return lead + out + tail;
}

/**
 * JSX seperti `Sisa {n} hari` menjadi tiga text node bersebelahan. Kalimatnya
 * dicoba utuh dulu supaya urutan kata bahasa lain benar, baru per potongan.
 */
function translateRun(nodes: Text[], t: Translate) {
  const sources = nodes.map((n) => sourceOf(textRecs.get(n), n.data));
  if (nodes.length > 1) {
    const whole = translateKeepingEdges(sources.join(""), t);
    if (whole !== null) {
      nodes.forEach((n, i) => writeText(n, sources[i], i === 0 ? whole : ""));
      return;
    }
  }
  nodes.forEach((n, i) => {
    const out = translateKeepingEdges(sources[i], t);
    if (out !== null) writeText(n, sources[i], out);
    else if (textRecs.has(n)) writeText(n, sources[i], sources[i]);
  });
}

function translateChildren(parent: Node, t: Translate) {
  // <option> tanpa value memakai teksnya sebagai nilai form: jangan diubah.
  if (parent instanceof HTMLOptionElement && !parent.hasAttribute("value")) return;
  let run: Text[] = [];
  const flush = () => {
    if (run.length) translateRun(run, t);
    run = [];
  };
  for (let n = parent.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === Node.TEXT_NODE) run.push(n as Text);
    else if (n.nodeType === Node.ELEMENT_NODE) flush();
  }
  flush();
}

function translateAttrs(el: Element, t: Translate) {
  for (const name of ATTRS) {
    const current = el.getAttribute(name);
    if (!current) continue;
    const recs = attrRecs.get(el) ?? {};
    const src = sourceOf(recs[name], current);
    const out = translateKeepingEdges(src, t) ?? src;
    if (out === src && !recs[name]) continue;
    recs[name] = { src, out };
    attrRecs.set(el, recs);
    if (current !== out) el.setAttribute(name, out);
  }
}

function walk(el: Element, t: Translate) {
  if (el.matches(SKIP)) {
    // Isinya dilewati, tapi placeholder <textarea> dan judul <iframe> tetap diterjemahkan.
    if (el.matches('textarea:not([translate="no"]), iframe:not([translate="no"])')) translateAttrs(el, t);
    return;
  }
  translateAttrs(el, t);
  translateChildren(el, t);
  for (let c = el.firstElementChild; c; c = c.nextElementSibling) walk(c, t);
}

function translateTree(root: Element, t: Translate) {
  if (!root.parentElement?.closest(SKIP)) walk(root, t);
}

const keep: Translate = () => null;

/** Mulai menerjemahkan `document`. Fungsi yang dikembalikan menghentikannya. */
export function startTranslation(t: Translate): () => void {
  const titleEl = () => document.head.querySelector("title");
  const translateTitle = () => {
    const el = titleEl();
    if (el) translateChildren(el, t);
  };

  translateTree(document.body, t);
  translateTitle();

  const observer = new MutationObserver((records) => {
    const parents = new Set<Node>();
    const trees = new Set<Element>();
    const attrs = new Set<Element>();
    let title = false;

    for (const r of records) {
      const host = r.type === "characterData" ? r.target.parentNode : r.target;
      if (!host) continue;
      if (document.head.contains(host)) {
        if (host === document.head || host.nodeName === "TITLE") title = true;
        continue;
      }
      if (r.type === "attributes") attrs.add(r.target as Element);
      else {
        parents.add(host);
        r.addedNodes.forEach((n) => {
          if (n.nodeType === Node.ELEMENT_NODE) trees.add(n as Element);
        });
      }
    }

    trees.forEach((el) => el.isConnected && translateTree(el, t));
    parents.forEach((p) => {
      if (p.isConnected && !(p as Element).closest?.(SKIP)) translateChildren(p, t);
    });
    attrs.forEach((el) => {
      if (el.isConnected && !el.closest('[translate="no"],[data-i18n-skip]')) translateAttrs(el, t);
    });
    if (title) translateTitle();

    // Buang catatan dari perubahan yang baru saja kita buat sendiri.
    observer.takeRecords();
  });

  const watch = { childList: true, characterData: true, subtree: true } as const;
  observer.observe(document.body, { ...watch, attributes: true, attributeFilter: [...ATTRS] });
  observer.observe(document.head, watch);

  // alert() dan confirm() berada di luar DOM.
  const { alert, confirm } = window;
  const say = (m?: unknown) => (typeof m === "string" ? (t(m) ?? m) : m);
  window.alert = (m) => alert.call(window, say(m) as string);
  window.confirm = (m) => confirm.call(window, say(m) as string);

  return () => {
    observer.disconnect();
    window.alert = alert;
    window.confirm = confirm;
  };
}

/** Kembalikan semua teks ke Bahasa Indonesia. */
export function restoreSource() {
  translateTree(document.body, keep);
  const title = document.head.querySelector("title");
  if (title) translateChildren(title, keep);
}

