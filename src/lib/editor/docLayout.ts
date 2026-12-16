import type { CSSProperties } from "react";
import type { DocFontSize, DocWidth } from "@/store/useStore";

/**
 * 「正文字号」 / 「页面宽度」 → the CSS custom properties the writing surface reads (editor.css, live-preview.css, live-blocks.css).
 * They apply to the article editor only (live preview and source mode, which share those stylesheets). The themed WeChat preview,
 * reading mode and exports are the publication format with their own typography (排版主题 / 字号 tuning), so they ignore these.
 *
 * The defaults ("m" / "standard") produce exactly the old hard-coded values: scale 1 and 760px.
 */
const FONT_SCALE: Record<DocFontSize, number> = { s: 0.9375, m: 1, l: 1.125 };
const MAX_WIDTH: Record<DocWidth, string> = {
  narrow: "640px",
  standard: "760px",
  wide: "960px",
  full: "none",
};

/** Persisted values are user data from localStorage: anything unknown falls back to the default rather than breaking layout */
export function docFontScale(size: unknown): number {
  return FONT_SCALE[size as DocFontSize] ?? 1;
}

export function docMaxWidth(width: unknown): string {
  return MAX_WIDTH[width as DocWidth] ?? MAX_WIDTH.standard;
}

/** Inline style for the article view's root: every descendant (title column, editor column) reads the same two variables */
export function docLayoutVars(size: unknown, width: unknown): CSSProperties {
  return {
    "--doc-font-scale": String(docFontScale(size)),
    "--doc-max-width": docMaxWidth(width),
  } as CSSProperties;
}
