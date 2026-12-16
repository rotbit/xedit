/**
 * File layout of 「导出全部文章」: `<folder>/<subfolder>/<title>.md`, uncategorized docs under 「未分类」/.
 *
 * Laid out so the folder import (useImportDocs) reads it back: it turns a file's directory path into its category, and files at the
 * import root would land in the fallback category, so uncategorized docs get their own 未分类 folder rather than the zip root.
 * Names must survive Windows, macOS and Linux file systems, so each segment is sanitized, and two docs whose paths only differ
 * in case (or sanitize to the same thing) get " (2)", " (3)"… since Windows and default macOS volumes are case-insensitive.
 */
import { UNCATEGORIZED, UNTITLED_DOC } from "@/lib/docDefaults";

export interface ExportDocRef {
  id: string;
  title: string;
  category?: string | null;
}

/** Windows reserves these device names in any case, with or without an extension */
const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;
/** Long enough for any real title; keeps full paths well under Windows' 260-character limit even a few folders deep */
const MAX_SEGMENT = 80;

/** One path segment (folder or file stem): no separators or characters Windows forbids, no trailing dot/space, never empty */
export function sanitizeSegment(name: string, fallback: string): string {
  let s = name
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  // Windows silently strips trailing dots and spaces, which would make two different names collide after unzip
  s = s.replace(/[. ]+$/, "");
  // "." / ".." as a folder name would walk out of the export folder
  if (/^\.+$/.test(s)) s = "";
  if (Array.from(s).length > MAX_SEGMENT) s = Array.from(s).slice(0, MAX_SEGMENT).join("").trim();
  if (!s) s = fallback;
  if (RESERVED.test(s)) s = `${s}_`;
  return s;
}

/** Each doc's path inside the archive, in input order; ids map 1:1 to distinct paths */
export function exportPaths(docs: ExportDocRef[]): Map<string, string> {
  const out = new Map<string, string>();
  const taken = new Set<string>();
  for (const doc of docs) {
    const folders = (doc.category || UNCATEGORIZED)
      .split("/")
      .map((seg) => seg.trim())
      .filter(Boolean)
      .map((seg) => sanitizeSegment(seg, "_"));
    const dir = folders.length ? `${folders.join("/")}/` : `${UNCATEGORIZED}/`;
    const stem = sanitizeSegment(doc.title, UNTITLED_DOC);
    let path = `${dir}${stem}.md`;
    for (let n = 2; taken.has(path.toLowerCase()); n++) path = `${dir}${stem} (${n}).md`;
    taken.add(path.toLowerCase());
    out.set(doc.id, path);
  }
  return out;
}

/** `xedit-export-2026-12-16.zip`, by the local calendar date */
export function exportZipName(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `xedit-export-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.zip`;
}
