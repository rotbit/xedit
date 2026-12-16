/**
 * Apple keyboard (⌘ ⌥ ⇧) vs everyone else (Ctrl Alt Shift). Same test CodeMirror uses to resolve "Mod".
 * During SSR there is no navigator; Mac is assumed there, matching what the original inline check did.
 */
export const IS_MAC = typeof navigator === "undefined" || /Mac|iPhone|iPad/i.test(navigator.userAgent);
