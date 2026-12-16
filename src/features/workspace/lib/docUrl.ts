/**
 * The open document lives in the address bar as `/?doc=<id>`; no open document is plain `/`.
 * These are the pure URL <-> state decisions behind useWorkspaceNav, kept apart so they can be tested without a browser.
 */

/** How a readingId change is written to history: a new entry, an in-place swap, or nothing (the URL already says so) */
export type HistoryMode = "push" | "replace";

/** The doc id a location's query string points at, or null when there is none (an empty ?doc= counts as none) */
export function docFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get("doc");
  return id ? id : null;
}

/** The workspace URL for a given open doc. Other query params are deliberately dropped: the ones Home consumes are one-shot */
export function docHref(id: string | null): string {
  return id ? `/?doc=${encodeURIComponent(id)}` : "/";
}

/**
 * Decide how moving from the URL's doc to the next one is recorded.
 * - Same doc: nothing to write (this is also what keeps a Back/Forward step from writing a new entry).
 * - An explicit intent wins: deletes and "doc not found" replace, so Back can't land on a doc that's gone.
 * - Doc -> doc replaces: Back from a doc returns to the view you came from, not through every doc you hopped across.
 * - Opening a doc from a view, or closing one, pushes, so Back undoes it like any other page change.
 */
export function historyModeFor(
  urlDoc: string | null,
  nextDoc: string | null,
  intent?: HistoryMode
): HistoryMode | null {
  if (urlDoc === nextDoc) return null;
  if (intent) return intent;
  if (urlDoc && nextDoc) return "replace";
  return "push";
}
