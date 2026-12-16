"use client";

import { useSyncExternalStore } from "react";
import { toast } from "@/components/Toast";
import { t } from "@/i18n/t";
import { getMirrorContent, getMirrorMeta } from "@/lib/docStore";
import { isDocOpenInEditor } from "@/lib/editor/mounted";
import { openSaveTarget } from "@/lib/export";
import { exportPaths, exportZipName } from "@/lib/exportPaths";
import { getLocalDocContent, isLocalId } from "@/lib/localDocs";
import { buildZip } from "@/lib/zip";
import { useStore } from "@/store/useStore";
import type { DocMeta } from "../types";

/**
 * 「导出全部文章」: every doc of the current library (the hidden 待办清单 doc included — it's user data; trash excluded) as a zip
 * of Markdown files laid out by folder (lib/exportPaths.ts). Content is the raw Markdown, same as the single-doc 导出 Markdown.
 *
 * Where bodies come from, per storage mode:
 * - browser-local and folder (vault) libraries: the local backend, read synchronously (the vault is loaded into memory on open);
 * - cloud: the offline mirror when it has the doc (including unsynced local edits, which are the newest copy), otherwise fetched
 *   from the API, at most 4 at a time. A doc that can't be read (offline, deleted meanwhile) is skipped and counted; the zip is still made.
 * The open doc is read from the editor after a flush, so the last few keystrokes not yet autosaved are included.
 *
 * Progress lives here rather than in a toast (toasts can't update in place): the Settings button shows "正在导出 12 / 80…".
 */

export interface ExportProgress {
  done: number;
  total: number;
}

let progress: ExportProgress | null = null;
const listeners = new Set<() => void>();

function setProgress(next: ExportProgress | null) {
  progress = next;
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** null while idle */
export function useExportProgress(): ExportProgress | null {
  return useSyncExternalStore(
    subscribe,
    () => progress,
    () => null
  );
}

const CONCURRENCY = 4;

async function fetchCloudContent(id: string): Promise<string | null> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return null;
  try {
    const res = await fetch(`/api/documents/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const doc = (await res.json()) as { content?: unknown };
    return typeof doc.content === "string" ? doc.content : null;
  } catch {
    return null;
  }
}

/** Synchronous sources first; null = must be fetched from the cloud (or is unreadable, for a local id) */
function localContent(id: string): string | null {
  if (isLocalId(id)) return getLocalDocContent(id);
  return getMirrorMeta(id) ? getMirrorContent(id) : null;
}

/**
 * @param docs The whole library, `library.allDocs` (null while it's still loading)
 */
export async function exportAllDocs(docs: DocMeta[] | null): Promise<void> {
  if (progress) return; // already running: the button is disabled, but the palette command can still be fired
  if (!docs) {
    toast(t("文库还在加载，请稍后再试"), "error");
    return;
  }
  if (docs.length === 0) {
    toast(t("没有可导出的文章"), "info");
    return;
  }
  // Ask where to save first, while the click still counts as a user gesture (see openSaveTarget)
  const target = await openSaveTarget(exportZipName(), "application/zip", ".zip");
  if (!target) return;

  const total = docs.length;
  setProgress({ done: 0, total });
  try {
    // Push the editor's throttled input into the store, then read the open doc from there
    window.dispatchEvent(new CustomEvent("xedit:save-now", { detail: { flushOnly: true } }));
    const store = useStore.getState();
    const openId = store.docId && isDocOpenInEditor(store.docId) ? store.docId : null;

    const titles = new Map(docs.map((d) => [d.id, d.title]));
    const contents = new Map<string, string>();
    const pending: string[] = [];
    let done = 0;
    for (const d of docs) {
      if (d.id === openId) {
        contents.set(d.id, store.content);
        titles.set(d.id, store.title);
      } else {
        const local = localContent(d.id);
        if (local !== null) contents.set(d.id, local);
        else if (!isLocalId(d.id)) {
          pending.push(d.id);
          continue;
        }
      }
      done++;
    }
    setProgress({ done, total });
    // Only this part takes noticeable time; say so once, for when it was started from the command palette and no counter is in view
    if (pending.length > 0) toast(t("正在从云端读取 {n} 篇文章…", { n: pending.length }), "info");

    // Cloud docs missing from the mirror: a small worker pool, so a large library neither floods the server nor takes forever
    let next = 0;
    const worker = async () => {
      while (next < pending.length) {
        const id = pending[next++];
        const content = await fetchCloudContent(id);
        if (content !== null) contents.set(id, content);
        done++;
        setProgress({ done, total });
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pending.length) }, worker));

    const included = docs.filter((d) => contents.has(d.id));
    const failed = total - included.length;
    if (included.length === 0) {
      await target.discard();
      toast(t("导出失败：没有读到任何文章内容"), "error");
      return;
    }
    const paths = exportPaths(
      included.map((d) => ({ id: d.id, title: titles.get(d.id) ?? d.title, category: d.category }))
    );
    const zip = buildZip(included.map((d) => ({ path: paths.get(d.id)!, data: contents.get(d.id)! })));
    await target.write(zip, "application/zip");
    if (failed > 0) {
      toast(t("已导出 {n} 篇文章，{m} 篇读取失败（可能是离线或已被删除）", { n: included.length, m: failed }), "error");
    } else {
      toast(t("已导出 {n} 篇文章", { n: included.length }), "success");
    }
  } catch {
    await target.discard().catch(() => {});
    toast(t("导出失败，请重试"), "error");
  } finally {
    setProgress(null);
  }
}
