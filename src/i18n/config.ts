/**
 * Bahasa yang didukung situs publik Cavallery.
 *
 * Teks asli di komponen tetap Bahasa Indonesia. Terjemahannya ada di
 * `src/i18n/dict/*.ts`, dan dipasang ke halaman oleh `LanguageRuntime`.
 */
export type Lang = "id" | "en" | "ja";

export interface LangOption {
  code: Lang;
  /** Kode tiga huruf yang tampil di tombol. */
  short: string;
  /** Nama bahasa dalam bahasanya sendiri. */
  name: string;
}

export const LANG_OPTIONS: LangOption[] = [
  { code: "id", short: "IDN", name: "Bahasa Indonesia" },
  { code: "en", short: "ENG", name: "English" },
  { code: "ja", short: "JPN", name: "日本語" },
];

export const DEFAULT_LANG: Lang = "id";
export const LANG_STORAGE_KEY = "cava_lang";

export const isLang = (v: unknown): v is Lang => v === "id" || v === "en" || v === "ja";

/** Dashboard pengurus dan portal kas (termasuk alamat lamanya) sengaja tetap Bahasa Indonesia. */
const UNTRANSLATED = "^/(internal|admin|cavallery-kas|kas|donasi|masuk|daftar|profil)(/|$)";
const UNTRANSLATED_RE = new RegExp(UNTRANSLATED);
export const isUntranslatedPath = (pathname: string) => UNTRANSLATED_RE.test(pathname);

/**
 * Dijalankan di <head> sebelum halaman digambar, lewat <script> di root layout.
 *
 * Urutan: pilihan pengunjung yang tersimpan → bahasa browser. Banyak HP di
 * Indonesia memakai antarmuka Inggris, jadi zona waktu Indonesia (atau "id" di
 * daftar bahasa browser) tetap dianggap pengunjung Indonesia.
 */
export const LANG_BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,l=null;
try{l=localStorage.getItem("${LANG_STORAGE_KEY}")}catch(e){}
if(l!=="id"&&l!=="en"&&l!=="ja"){
var n=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||"id"]).map(function(x){return String(x).toLowerCase()});
var z="";try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch(e){}
var id=n.some(function(x){return /^(id|in|jv|su)(-|$)/.test(x)})||/^Asia\\/(Jakarta|Makassar|Jayapura|Pontianak|Ujung_Pandang)$/.test(z);
l=/^ja(-|$)/.test(n[0])?"ja":id?"id":z==="Asia/Tokyo"?"ja":"en";
}
d.setAttribute("data-lang",l);
if(l!=="id"&&!new RegExp("${UNTRANSLATED}").test(location.pathname)){d.lang=l;d.setAttribute("data-lang-pending","")}
}catch(e){}})();`;
