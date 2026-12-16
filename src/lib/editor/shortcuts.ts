/**
 * The editor's formatting shortcut table, plus two keyboard-only line commands (to body text, ordered/bullet lists).
 *
 * Bindings all go through runFormatCommand in commands.ts, the same entry as the floating toolbar, slash menu, and command palette,
 * so formatting behavior is defined in one place. Only "back to body text" and "list toggle" have no entry in the command table
 * (and no toolbar buttons), so they're implemented here.
 *
 * Key choices (mac):
 * - ⌘⇧C is Chrome's "Inspect Element", which pages can't intercept, so inline code uses ⌘⇧K; ⌘` / ⌘⇧` are macOS
 *   window cycling and never reach the page either, so they're unusable.
 * - ⌘E / ⌘⇧E / ⌘/ / ⌘⇧P / ⌘O / ⌘P are already consumed globally in the capture phase by useEditorViewMode and Home,
 *   so they're all avoided here.
 * - Headings use ⌘⌥1/2/3, ⌘⌥0 returns to body text; ⌘⌥ combos are unused in Chrome/Safari.
 */

import type { ChangeSpec, EditorState, Line } from "@codemirror/state";
import type { EditorView, KeyBinding } from "@codemirror/view";
import { runFormatCommand, type FormatCommand, type Notify } from "@/lib/editor/commands";
import { tk } from "@/i18n/t";

/** Lines covered by the selection; a selection ending exactly at the next line start doesn't include that line (same convention as format.ts) */
function selectedLines(state: EditorState): Line[] {
  const range = state.selection.main;
  const first = state.doc.lineAt(range.from).number;
  const last = state.doc.lineAt(range.empty ? range.to : range.to - 1).number;
  const out: Line[] = [];
  for (let n = first; n <= last; n++) out.push(state.doc.line(n));
  return out;
}

/** With an empty selection, map the cursor with assoc=1 so it isn't left before the newly inserted marker after a prefix change (see format.ts) */
function applyLineChanges(view: EditorView, changes: ChangeSpec[]): void {
  const { state } = view;
  const range = state.selection.main;
  if (changes.length) {
    const set = state.changes(changes);
    view.dispatch({
      changes: set,
      ...(range.empty ? { selection: { anchor: set.mapPos(range.head, 1) } } : {}),
    });
  }
  view.focus();
}

/** Heading markers at line start; indentation and quote markers may precede them, which are kept while only `#` is stripped */
const HEADING_HEAD = /^([ \t]*(?:>[ \t]*)*)(#{1,6})[ \t]+/;
/** List markers at line start; a task item's `[ ]` counts as part of the marker */
const LIST_HEAD = /^([ \t]*)(?:[-*+]|\d+[.)])(?:[ \t]+\[[ xX]\])?[ \t]+/;
const BULLET_HEAD = /^[ \t]*[-*+][ \t]+(?!\[[ xX]\][ \t])/;
const ORDERED_HEAD = /^[ \t]*\d+[.)][ \t]+/;

/** Back to body text: strip only heading markers, keeping indentation, quotes, and the following text */
export function toParagraph(view: EditorView): void {
  const changes: ChangeSpec[] = [];
  for (const line of selectedLines(view.state)) {
    const m = line.text.match(HEADING_HEAD);
    if (m) changes.push({ from: line.from + m[1].length, to: line.from + m[0].length, insert: "" });
  }
  applyLineChanges(view, changes);
}

/**
 * Bullet/ordered list toggle: if all selected lines are already this list type, strip the markers; otherwise convert all to this type
 * (other list markers are replaced in place, not stacked as `- 1. `). Ordered lists are renumbered in selection order,
 * but existing numbering in the surrounding context isn't maintained; that's auto-renumbering, a separate concern.
 */
export function toggleList(view: EditorView, ordered: boolean): void {
  const lines = selectedLines(view.state);
  const head = ordered ? ORDERED_HEAD : BULLET_HEAD;
  const allSame = lines.every((line) => head.test(line.text));
  const changes: ChangeSpec[] = [];
  let index = 0;
  for (const line of lines) {
    const m = line.text.match(LIST_HEAD);
    const indent = m ? m[1] : line.text.slice(0, line.text.length - line.text.trimStart().length);
    const to = line.from + (m ? m[0].length : indent.length);
    index += 1;
    changes.push({
      from: line.from + indent.length,
      to,
      insert: allSame ? "" : ordered ? `${index}. ` : "- ",
    });
  }
  applyLineChanges(view, changes);
}

/** Shortcuts share the command entry with the toolbar and slash menu; formatting behavior is defined only in the command layer. */
function formatKey(key: string, cmd: FormatCommand, notify: Notify): KeyBinding {
  return {
    key,
    run: (view) => {
      runFormatCommand(view, cmd, notify);
      return true;
    },
  };
}

function localKey(key: string, run: (view: EditorView) => void): KeyBinding {
  return {
    key,
    run: (view) => {
      run(view);
      return true;
    },
  };
}

/** One formatting shortcut: a CodeMirror key spec, its label for the 「快捷键」 sheet, and either a command-layer command or a line command */
export interface FormatShortcut {
  key: string;
  /** Chinese source text (marked with tk), rendered as t(label) */
  label: string;
  action: FormatCommand | ((view: EditorView) => void);
}

/**
 * The single table both the editor keymap (formatShortcuts below) and the 「快捷键」 cheat sheet read,
 * so the sheet can't list a binding that doesn't exist or miss one that does.
 */
export const FORMAT_SHORTCUTS: readonly FormatShortcut[] = [
  { key: "Mod-b", label: tk("加粗"), action: "bold" },
  { key: "Mod-i", label: tk("斜体"), action: "italic" },
  { key: "Mod-Shift-x", label: tk("删除线"), action: "strike" },
  { key: "Mod-Shift-k", label: tk("行内代码"), action: "code" },
  { key: "Mod-k", label: tk("链接"), action: "link" },
  { key: "Mod-Alt-1", label: tk("标题 1"), action: "h1" },
  { key: "Mod-Alt-2", label: tk("标题 2"), action: "h2" },
  { key: "Mod-Alt-3", label: tk("标题 3"), action: "h3" },
  { key: "Mod-Alt-0", label: tk("正文"), action: toParagraph },
  { key: "Mod-Shift-.", label: tk("引用"), action: "quote" },
  { key: "Mod-Shift-8", label: tk("无序列表"), action: (view) => toggleList(view, false) },
  { key: "Mod-Shift-7", label: tk("有序列表"), action: (view) => toggleList(view, true) },
  { key: "Mod-Shift-9", label: tk("待办列表"), action: "tasklist" },
];

export function formatShortcuts(notify: Notify): KeyBinding[] {
  return FORMAT_SHORTCUTS.map(({ key, action }) =>
    typeof action === "string" ? formatKey(key, action, notify) : localKey(key, action)
  );
}
