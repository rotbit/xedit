/**
 * Local document library: Obsidian-style local-first storage when logged out.
 *
 * This is just a facade: storage is implemented by a backend in `@/lib/localBackend` (localStorage by default,
 * or the disk Vault); the facade handles uniform sorting and the "local data changed" broadcast.
 */

import { getLocalBackend, type LocalDocMeta } from "./localBackend";

export { summarize } from "./localBackend";
export type { LocalDocMeta };

/**
 * Broadcast on writes to the local library/cloud mirror so library lists refresh immediately (e.g. renaming while editing updates the sidebar).
 * A full sync round completing has its own SYNC_DONE_EVENT; this event only means "local data changed".
 */
export const DOCS_CHANGED_EVENT = "xedit:docs-changed";

export function notifyDocsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(DOCS_CHANGED_EVENT));
}

/**
 * The open document's content was replaced wholesale (e.g. the disk file changed externally and was re-read):
 * the editor remounts on hearing this so CodeMirror picks up the new content from the store.
 */
export const DOC_REPLACED_EVENT = "xedit:doc-replaced";

export function notifyDocReplaced(docId: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(DOC_REPLACED_EVENT, { detail: docId }));
}

/**
 * A document's id changed under us: a local doc written while logged out (or offline) was uploaded and now lives on as a cloud doc.
 * The open document, the address bar and pins all key on the id, so they listen and move to the new one instead of showing
 * "this doc doesn't exist". detail = { from, to }.
 */
export const DOC_ID_CHANGED_EVENT = "xedit:doc-id-changed";

/** Remembered moves, so a ?doc=<old id> URL opened after the upload (e.g. after the login redirect) can still find its doc */
const K_MOVED = "xedit.doc-moved";
/** Uploads happen once per local doc; a short tail is plenty to cover the reload right after login */
const MAX_MOVED = 50;

function readMoved(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(K_MOVED) ?? "{}");
    return v && typeof v === "object" ? (v as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function notifyDocIdChanged(from: string, to: string) {
  if (typeof window === "undefined" || from === to) return;
  try {
    const moved = Object.entries({ ...readMoved(), [from]: to }).slice(-MAX_MOVED);
    localStorage.setItem(K_MOVED, JSON.stringify(Object.fromEntries(moved)));
  } catch {
    /* Without storage the live event below still covers the open session */
  }
  window.dispatchEvent(new CustomEvent(DOC_ID_CHANGED_EVENT, { detail: { from, to } }));
}

/** Where a local doc went after it was uploaded, or null if it never moved */
export function movedDocId(id: string): string | null {
  if (typeof window === "undefined") return null;
  return readMoved()[id] ?? null;
}

/**
 * The document the reader was asked to open doesn't exist (deleted, trashed, another device's local doc, no permission).
 * The reader shows the reason; navigation listens so it can drop back to the list and clean ?doc= from the address bar.
 * detail = the missing id.
 */
export const DOC_MISSING_EVENT = "xedit:doc-missing";

export function notifyDocMissing(docId: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(DOC_MISSING_EVENT, { detail: docId }));
}

/** The local- prefix distinguishes local documents from cloud cuids */
export const isLocalId = (id: string | null | undefined): boolean =>
  typeof id === "string" && id.startsWith("local-");

export function listLocalDocs(): LocalDocMeta[] {
  return [...getLocalBackend().listDocs()].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function getLocalDocContent(id: string): string | null {
  return getLocalBackend().getContent(id);
}

export function createLocalDoc(init: {
  title?: string;
  content?: string;
  category?: string;
}): LocalDocMeta {
  return getLocalBackend().createDoc(init);
}

export function updateLocalDoc(
  id: string,
  patch: { title?: string; content?: string; category?: string }
) {
  if (getLocalBackend().updateDoc(id, patch)) notifyDocsChanged();
}

export function deleteLocalDoc(id: string) {
  getLocalBackend().deleteDoc(id);
}

export function listLocalCats(): string[] {
  return getLocalBackend().listCats();
}

export function saveLocalCats(cats: string[]) {
  getLocalBackend().saveCats(cats);
}
