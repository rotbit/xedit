"use client";

import { useEffect, useRef, useState } from "react";
import { isDocumentSaved, persistEditorDocument } from "@/lib/editor/persistence";
import { DOC_ID_CHANGED_EVENT, DOC_MISSING_EVENT } from "@/lib/localDocs";
import { useStore } from "@/store/useStore";
import { ALL, ASSETS, TODAY, TRASH, isVirtualCat } from "../constants";
import { docFromSearch, docHref, historyModeFor, type HistoryMode } from "../lib/docUrl";
import { markOpened } from "../lib/recentOpens";
import { removeLocal } from "../lib/storage";
import type { SidebarPrefs } from "./useSidebarPrefs";

/** Local memory left over from the multi-tab era; clear it on sight so it doesn't keep occupying localStorage */
const K_LEGACY_TABS = "xedit:open-tabs";

/**
 * Save before switching away from the current doc. The editor's input callback is throttled at ~120ms and autosave debounced at 800ms,
 * so switching docId directly would let the new doc's load overwrite those two windows of unsaved edits (useEditorDoc has no flush).
 * First dispatch an event so the editor synchronously flushes the pending change into the store, then write to disk here — since saving starts here,
 * the event carries a flushOnly flag so useEditorSave doesn't run a manual save again (toast + version archive).
 */
function flushEditorBeforeSwitch(nextId: string | null) {
  if (typeof window === "undefined") return;
  const before = useStore.getState();
  if (!before.docId || before.docId === nextId) return;
  window.dispatchEvent(new CustomEvent("xedit:save-now", { detail: { flushOnly: true } }));
  const doc = useStore.getState();
  // With no unsaved changes, don't rewrite the mirror for nothing (it would mark it dirty and push to the cloud once more)
  if (doc.docId !== before.docId || isDocumentSaved(doc)) return;
  // The status line belongs to the new doc now, so don't touch saveState here; push failures are still covered by mirror dirty + the sync engine
  void persistEditorDocument(doc, () => {});
}

/**
 * The open doc was uploaded and got a cloud id while it was open. Move the editor's buffer over to the new id before the reader
 * follows: the local copy is already deleted, so an autosave still aimed at the old id would silently go nowhere.
 */
function moveOpenDoc(from: string, to: string) {
  window.dispatchEvent(new CustomEvent("xedit:save-now", { detail: { flushOnly: true } }));
  const s = useStore.getState();
  if (s.docId !== from) return;
  const unsaved = !isDocumentSaved(s);
  useStore.setState({ docId: to });
  if (unsaved) void persistEditorDocument({ ...useStore.getState(), docId: to }, () => {});
}

interface Params {
  prefs: SidebarPrefs;
  /** Opening a doc also closes any doc menu that might still be open */
  closeDocMenu: () => void;
}

/**
 * Workspace navigation: current category / doc being read / search query.
 * Only one doc is open at a time; readingId null means we're on the list view.
 *
 * The open doc lives in the address bar: `/?doc=<id>` while reading, `/` otherwise, so reload, Back/Forward, bookmarks and
 * a second tab all work. React state stays the source of truth and is mirrored into history with the native pushState /
 * replaceState, which this Next version patches to stay in sync with its router (no RSC request per switch; see
 * "Native History API" in node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md).
 * The category view is not in the URL: Back from a doc returns to whatever view was showing underneath it.
 *
 * Only an explicit doc URL reopens a doc: plain `/` after a reload still lands on Today, so the last doc never blocks you.
 */
export function useWorkspaceNav({ prefs, closeDocMenu }: Params) {
  // Home = Today page (todos + recent writing); the ALL view still exists, reached from Today's "All" or a command
  const [activeCat, setActiveCat] = useState<string>(TODAY);
  const [search, setSearch] = useState("");
  // A full page load (reload, bookmark, the /edit/[id] redirect) arrives with ?doc= already in the address bar
  const [readingId, setReading] = useState<string | null>(() =>
    typeof window === "undefined" ? null : docFromSearch(window.location.search)
  );
  /** How the next readingId change should be written to history, when it isn't the default (see historyModeFor) */
  const intentRef = useRef<HistoryMode | undefined>(undefined);
  /** Latest readingId for the window listeners below, which are registered once */
  const readingRef = useRef(readingId);

  const goTo = (id: string | null, intent?: HistoryMode) => {
    intentRef.current = intent;
    setReading(id);
  };

  // Mirror readingId into the address bar. Reading window.location (not useSearchParams) compares against what history
  // really holds right now, so a Back/Forward step that already set the URL writes nothing
  useEffect(() => {
    readingRef.current = readingId;
    const intent = intentRef.current;
    intentRef.current = undefined;
    if (window.location.pathname !== "/") return;
    const mode = historyModeFor(docFromSearch(window.location.search), readingId, intent);
    if (!mode) return;
    const href = docHref(readingId);
    if (mode === "push") window.history.pushState(null, "", href);
    else window.history.replaceState(null, "", href);
  }, [readingId]);

  useEffect(() => {
    // Back/Forward: follow the URL. Leaving a doc this way still flushes its last keystrokes, like any other switch
    const onPop = () => {
      if (window.location.pathname !== "/") return;
      const next = docFromSearch(window.location.search);
      if (next === readingRef.current) return;
      flushEditorBeforeSwitch(next);
      setReading(next);
    };
    // The reader couldn't load the doc (and already said why): back to the list, and take the dead id out of history.
    // No flush: there is nothing of that doc worth writing back
    const onMissing = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== readingRef.current) return;
      intentRef.current = "replace";
      setReading(null);
    };
    // The open local doc was uploaded and became a cloud doc: keep it open under its new id
    const onIdChanged = (e: Event) => {
      const { from, to } = (e as CustomEvent<{ from: string; to: string }>).detail;
      if (readingRef.current !== from) return;
      moveOpenDoc(from, to);
      intentRef.current = "replace";
      setReading(to);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener(DOC_MISSING_EVENT, onMissing);
    window.addEventListener(DOC_ID_CHANGED_EVENT, onIdChanged);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(DOC_MISSING_EVENT, onMissing);
      window.removeEventListener(DOC_ID_CHANGED_EVENT, onIdChanged);
    };
  }, []);

  // Record "Recently opened": sidebar clicks, ?doc= deep links and editor route redirects all end up at readingId, so recording here covers them all
  useEffect(() => {
    if (readingId) markOpened(readingId);
  }, [readingId]);

  // The tab bar is gone; clear the memory older versions left locally, once
  useEffect(() => {
    removeLocal(K_LEGACY_TABS);
  }, []);

  /** Global sidebar search: typing while in reading/image library/Today view switches back to the doc list first (those views don't show search results) */
  const onSearch = (v: string) => {
    setSearch(v);
    if (!v) return;
    goTo(null);
    if (activeCat === ASSETS || activeCat === TODAY) setActiveCat(ALL);
  };

  const openCategory = (path: string) => {
    setActiveCat(path);
    goTo(null);
    setSearch("");
    prefs.closeDrawerOnMobile();
    if (!isVirtualCat(path)) prefs.expandPath(path);
  };

  const openDoc = (id: string) => {
    // The trash view can't render the reader; switch back to a regular view before opening
    if (activeCat === TRASH) setActiveCat(ALL);
    flushEditorBeforeSwitch(id);
    goTo(id);
    closeDocMenu();
    prefs.closeDrawerOnMobile();
  };

  /**
   * Close the doc from the UI (the breadcrumb ×). Pushes `/` rather than calling history.back(): the doc may have been the
   * first entry (a bookmark or reload), and back() would then leave the app. Back after closing simply reopens the doc.
   */
  const closeDoc = () => {
    flushEditorBeforeSwitch(null);
    goTo(null);
  };

  /**
   * Open a doc; null = back to list view, used when the open doc goes away (deleted, its library closed or reset).
   * Those replace the history entry so Back can't land on a doc that no longer exists.
   */
  const setReadingId = (id: string | null) => {
    // No flush when returning to the list: deleting a doc goes through this path too, and writing the deleted doc back to the mirror would "revive" it
    if (id === null) goTo(null, "replace");
    else openDoc(id);
  };

  return {
    activeCat,
    setActiveCat,
    readingId,
    setReadingId,
    search,
    onSearch,
    isTrash: activeCat === TRASH,
    openCategory,
    openDoc,
    closeDoc,
  };
}

export type WorkspaceNav = ReturnType<typeof useWorkspaceNav>;
