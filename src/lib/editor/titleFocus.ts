/**
 * "Focus the title when this doc opens": a one-shot hand-off from whoever creates a blank doc to the article view that loads it.
 *
 * A blank doc's first job is a name; with the caret in the body, libraries fill up with 「未命名文章」. Docs created with content
 * (guide, templates, daily note, imports, wiki-link targets) don't ask, so they keep the caret in the body.
 * Module state rather than a store field: it's consumed once by the next load of that id and never persisted or rendered.
 */
let pending: string | null = null;

export function requestTitleFocus(docId: string): void {
  pending = docId;
}

/** True once for the requested id; any other id clears a stale request so it can't fire on a later, unrelated open */
export function consumeTitleFocus(docId: string): boolean {
  const hit = pending === docId;
  pending = null;
  return hit;
}
