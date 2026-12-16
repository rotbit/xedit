"use client";

import { useSyncExternalStore } from "react";
import { readLocal, writeLocal } from "./storage";

/**
 * Pinned documents (置顶), stored per device in localStorage: { [library scope]: docIds in pin order, newest last }.
 *
 * Why local and not on the server: there is no column for it and no migration is possible right now, so pins are a
 * deliberate per-device preference that doesn't sync. Losing them costs a few clicks, nothing else.
 *
 * Why scoped by library: the same browser holds up to three libraries (cloud, browser-local, a disk folder) whose ids never
 * overlap. Pruning "ids not in the current library" without a scope would wipe the other libraries' pins every time you
 * log in or open a folder.
 */
const KEY = "xedit.pins";
/** Dispatched after writes in this page so usePins refreshes (the storage event only fires in other tabs) */
export const PINS_EVENT = "xedit:pins";
/** A pin list is a short shortcut list, not a second library; cap it so a stuck loop can't grow it forever */
const MAX_PINS = 50;

export type PinState = Readonly<Record<string, readonly string[]>>;

/** Library scope key: one per cloud account mode, the browser library, and each disk folder (by folder name) */
export function pinScope(mode: { localMode: boolean; vaultName: string | null }): string {
  if (!mode.localMode) return "cloud";
  return mode.vaultName === null ? "browser" : `vault:${mode.vaultName}`;
}

const EMPTY_STATE: PinState = Object.freeze({});
const EMPTY_LIST: readonly string[] = Object.freeze([]);

export function parsePins(raw: string | null): PinState {
  if (!raw) return EMPTY_STATE;
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return EMPTY_STATE;
    const out: Record<string, string[]> = {};
    for (const [scope, ids] of Object.entries(data as Record<string, unknown>)) {
      if (!Array.isArray(ids)) continue;
      const clean = [...new Set(ids.filter((id): id is string => typeof id === "string" && id !== ""))];
      if (clean.length) out[scope] = clean;
    }
    return out;
  } catch {
    return EMPTY_STATE;
  }
}

/** Pin or unpin: a new pin goes to the end so the section reads in the order things were pinned */
export function togglePin(state: PinState, scope: string, id: string): PinState {
  const list = state[scope] ?? EMPTY_LIST;
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-MAX_PINS);
  return withScope(state, scope, next);
}

/** Whether an id has the shape of a doc in this scope's library: browser docs are local-<uuid>, folder docs local-v:<path>, cloud docs anything else */
function ownsId(scope: string, id: string): boolean {
  if (scope === "cloud") return !id.startsWith("local-");
  if (scope === "browser") return id.startsWith("local-") && !id.startsWith("local-v:");
  return id.startsWith("local-v:");
}

/**
 * Drop pins whose doc is gone from this scope's library (deleted, trashed, renamed on disk). Returns the same object if nothing changed.
 *
 * Guarded so a list that isn't really this library can't wipe the pins wholesale: a list with no id of this scope's shape
 * (one render during a login or library switch, or an empty mirror right after login before the first sync) is ignored,
 * and only ids of the scope's shape are judged. A pin that survives this way is harmless: the sidebar only shows pins
 * whose doc is in the list.
 */
export function prunePins(state: PinState, scope: string, liveIds: ReadonlySet<string>): PinState {
  const list = state[scope];
  if (!list) return state;
  if (![...liveIds].some((id) => ownsId(scope, id))) return state;
  const kept = list.filter((id) => liveIds.has(id) || !ownsId(scope, id));
  return kept.length === list.length ? state : withScope(state, scope, kept);
}

/**
 * A doc changed id (a local doc uploaded after login becomes a cloud doc): keep the pin, now under the destination library,
 * at the end of its list. Returns the same object if the doc wasn't pinned anywhere.
 */
export function remapPin(state: PinState, from: string, to: string, toScope: string): PinState {
  let next = state;
  let found = false;
  for (const [scope, list] of Object.entries(state)) {
    if (!list.includes(from)) continue;
    found = true;
    next = withScope(next, scope, list.filter((id) => id !== from));
  }
  if (!found) return state;
  const target = next[toScope] ?? EMPTY_LIST;
  return target.includes(to) ? next : withScope(next, toScope, [...target, to]);
}

function withScope(state: PinState, scope: string, list: readonly string[]): PinState {
  const next: Record<string, readonly string[]> = { ...state };
  if (list.length) next[scope] = list;
  else delete next[scope];
  return next;
}

/* —— Storage + subscription (same shape as recentOpens) —— */

let cacheRaw: string | null | undefined;
let cacheValue: PinState = EMPTY_STATE;

export function readPins(): PinState {
  const raw = readLocal(KEY);
  if (raw === cacheRaw) return cacheValue;
  cacheRaw = raw;
  cacheValue = parsePins(raw);
  return cacheValue;
}

/** Write only real changes: every write fans out to every subscriber (sidebar, menus, reader header) */
export function writePins(next: PinState): void {
  if (next === readPins()) return;
  writeLocal(KEY, JSON.stringify(next));
  cacheRaw = undefined;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PINS_EVENT));
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === KEY) onChange();
  };
  window.addEventListener(PINS_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PINS_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The pin list of one library scope, in pin order; always empty during SSR */
export function usePinList(scope: string): readonly string[] {
  const state = useSyncExternalStore(subscribe, readPins, () => EMPTY_STATE);
  return state[scope] ?? EMPTY_LIST;
}
