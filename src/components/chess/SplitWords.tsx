"use client";
import { Fragment, type ElementType } from "react";
import { useI18nState, useT } from "@/i18n/store";

interface Props {
  text: string;
  as?: ElementType;
  className?: string;
  wordClassName?: string;
}

/** Japanese has no spaces, so break it at word boundaries to keep long titles wrapping. */
function splitJapanese(text: string): string[] {
  if (typeof Intl === "undefined" || !("Segmenter" in Intl)) return Array.from(text);
  const out: string[] = [];
  for (const { segment, isWordLike } of new Intl.Segmenter("ja", { granularity: "word" }).segment(text)) {
    if (!isWordLike && out.length) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
}

/**
 * Splits text into masked words for GSAP per-word reveals (useReveal "words").
 * Server-renderable: the text is fully visible without JavaScript.
 * The space sits *outside* each mask so it is never clipped away.
 */
export default function SplitWords({ text, as: Tag = "span", className, wordClassName }: Props) {
  const t = useT();
  const { lang } = useI18nState();
  const label = t(text);
  const solid = lang === "ja" && /[\u3040-\u30ff\u4e00-\u9fff]/.test(label);
  const words = solid ? splitJapanese(label) : label.split(/\s+/).filter(Boolean);
  return (
    <Tag className={className} data-i18n-skip="">
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span className={`cv-word ${wordClassName || ""}`}>
            <span className="cv-word__in">{w}</span>
          </span>
          {i < words.length - 1 && !solid ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
