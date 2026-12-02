import {
  Prec,
  type EditorState,
  type Extension,
  type Line,
  type TransactionSpec,
} from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { fenceAt, type FencedBlock } from "@/lib/livePreview/fenceKeys";

/**
 * Leaving a fenced code block that ends the document.
 *
 * Why: when the block is the last thing in the doc there is no line below it. ArrowDown on the last line goes nowhere,
 * clicks under the card land back on its last line, and Enter only adds code lines — the caret is trapped inside.
 * Worse, an unclosed block (no closing ```) still renders as a complete card, so nothing hints at why.
 *
 * Fix: ArrowDown on the doc's last line, ⌘/Ctrl+Enter anywhere in a block, and a click below the doc all "exit" the block:
 * close it if it's unclosed, then put the caret on a line below it (creating one when needed).
 * Enter at the end of a freshly typed opening fence also writes the closing fence right away, so new blocks start closed.
 *
 * The doc-changing logic is pure functions of (state, pos) returning a TransactionSpec, so they're testable without a view.
 * Attached to livePreview, so source mode is untouched.
 */

/** Opening fence's mark text (``` / ~~~~, exact length) and the line prefix a closing fence / content line needs */
function fenceShape(state: EditorState, block: FencedBlock): { fence: string; prefix: string } | null {
  const mark = block.node.getChild("CodeMark");
  if (!mark) return null;
  const fence = state.sliceDoc(mark.from, mark.to);
  // Text before the mark on the opening line: indentation, `> ` quote markers, or a list marker (`- `, `1. `).
  // Quote markers are kept so the fence stays inside the quote; list markers turn into spaces (continuation indent),
  // otherwise the closing fence would start a new list item
  const prefix = state.sliceDoc(block.firstLine.from, mark.from).replace(/[^\s>]/g, " ");
  return { fence, prefix };
}

/** Line has nothing but whitespace (after the container prefix, e.g. `> ` in a quote) */
function isBlankLine(line: Line, prefix: string): boolean {
  const head = line.text.slice(0, prefix.length);
  return /^[\s>]*$/.test(head) && line.text.slice(prefix.length).trim() === "";
}

/** Last line of the block as the parser and the decorations see it (an unclosed block runs to node.to) */
function blockEndLine(state: EditorState, block: FencedBlock): Line {
  return block.lastLine ?? state.doc.lineAt(Math.min(block.node.to, state.doc.length));
}

/**
 * Insert `fenceText` at `at` (end of a line), then put the caret on the line below it:
 * - nothing below (`at` is the doc end): append a newline, caret at the new end;
 * - a line below exists: caret at its start; with `fresh` and that line non-blank, insert an empty line first and land on it.
 */
function caretBelow(state: EditorState, at: number, fenceText: string, fresh: boolean): TransactionSpec {
  let insert = fenceText;
  let anchor: number;
  if (at >= state.doc.length) {
    insert += "\n";
    anchor = at + insert.length;
  } else {
    const next = state.doc.lineAt(at + 1);
    if (fresh && next.text.trim() !== "") {
      insert += "\n";
      anchor = at + insert.length;
    } else {
      anchor = at + insert.length + 1;
    }
  }
  if (!insert) return { selection: { anchor }, scrollIntoView: true };
  return {
    changes: { from: at, insert },
    selection: { anchor },
    userEvent: "input",
    scrollIntoView: true,
  };
}

export interface FenceExitOptions {
  /** ⌘/Ctrl+Enter: when the line after the block has text, open an empty line instead of landing at the start of that text */
  fresh?: boolean;
}

/**
 * Leave the fenced block at pos downward; null when pos isn't in a block.
 * - Closed block: caret to the line after the closing fence (appending one when the fence ends the doc).
 * - Unclosed block: a closing fence (same mark, same container prefix) goes after the last non-blank content line,
 *   then the caret goes below it. Trailing blank lines the user left in the block (pressing Enter while trapped)
 *   are not deleted: they end up below the closing fence, and the caret lands on the first of them.
 */
export function exitFenceSpec(
  state: EditorState,
  pos: number,
  options: FenceExitOptions = {}
): TransactionSpec | null {
  const block = fenceAt(state, pos);
  if (!block) return null;
  const fresh = options.fresh ?? false;

  if (block.lastLine) return caretBelow(state, block.lastLine.to, "", fresh);

  const shape = fenceShape(state, block);
  if (!shape) return null;
  const { doc } = state;
  const end = blockEndLine(state, block);
  let closeAt = block.firstLine.to;
  for (let n = end.number; n > block.firstLine.number; n--) {
    const line = doc.line(n);
    if (!isBlankLine(line, shape.prefix)) {
      closeAt = line.to;
      break;
    }
  }
  return caretBelow(state, closeAt, `\n${shape.prefix}${shape.fence}`, fresh);
}

/**
 * Enter at the end of an unclosed opening fence line: write an empty content line plus the closing fence, caret on the content line.
 * Only when nothing but whitespace follows in the block — with text after it the user may be wrapping existing lines, so null.
 * Trailing whitespace lines are replaced only when the block runs to the doc end; a block that ends mid-doc
 * (inside a list or quote) keeps the blank lines that separate it from what follows.
 */
export function fenceAutoCloseSpec(state: EditorState, pos: number): TransactionSpec | null {
  const block = fenceAt(state, pos);
  if (!block || block.closed) return null;
  const line = state.doc.lineAt(pos);
  if (line.number !== block.firstLine.number || pos !== line.to) return null;
  const shape = fenceShape(state, block);
  if (!shape) return null;

  const { doc } = state;
  const end = blockEndLine(state, block);
  for (let n = line.number + 1; n <= end.number; n++) {
    if (!isBlankLine(doc.line(n), shape.prefix)) return null;
  }
  const to = end.number === doc.lines ? end.to : line.to;
  const insert = `\n${shape.prefix}\n${shape.prefix}${shape.fence}`;
  return {
    changes: { from: line.to, to, insert },
    selection: { anchor: line.to + 1 + shape.prefix.length },
    userEvent: "input",
    scrollIntoView: true,
  };
}

/** Single empty caret, or null */
function singleCaret(state: EditorState): number | null {
  const { ranges, main } = state.selection;
  return ranges.length === 1 && main.empty ? main.head : null;
}

/** The doc's last line belongs to a fenced block (content of an unclosed block, closing fence, or a lone opening line) */
export function docEndsInFence(state: EditorState): boolean {
  return fenceAt(state, state.doc.length) !== null;
}

function run(view: EditorView, spec: TransactionSpec | null): boolean {
  if (!spec || view.state.readOnly) return false;
  view.dispatch(spec);
  return true;
}

/** Caret is already on the last visual row of the doc (a soft-wrapped last line moves between its rows first) */
function onLastVisualRow(view: EditorView, head: number): boolean {
  const end = view.state.doc.length;
  if (head === end) return true;
  const a = view.coordsAtPos(head, 1) ?? view.coordsAtPos(head, -1);
  const b = view.coordsAtPos(end, -1) ?? view.coordsAtPos(end, 1);
  if (!a || !b) return true;
  return (a.top + a.bottom) / 2 >= b.top;
}

function arrowDown(view: EditorView): boolean {
  const { state } = view;
  const head = singleCaret(state);
  if (head === null) return false;
  if (state.doc.lineAt(head).number !== state.doc.lines) return false;
  if (!fenceAt(state, head)) return false;
  if (!onLastVisualRow(view, head)) return false;
  return run(view, exitFenceSpec(state, head));
}

function modEnter(view: EditorView): boolean {
  const head = singleCaret(view.state);
  if (head === null) return false;
  return run(view, exitFenceSpec(view.state, head, { fresh: true }));
}

function enter(view: EditorView): boolean {
  const head = singleCaret(view.state);
  if (head === null) return false;
  return run(view, fenceAutoCloseSpec(view.state, head));
}

export const fenceExit: Extension = [
  Prec.high(
    keymap.of([
      { key: "ArrowDown", run: arrowDown },
      // Typora's convention; outside a block it falls through to defaultKeymap's insertBlankLine
      { key: "Mod-Enter", run: modEnter },
    ])
  ),
  // Prec.highest: markdownKeymap's Enter (Prec.high, registered earlier) would otherwise continue `> ` / list markup
  // first when the fence sits inside a quote or list. The slash / `[[` menus never open with the caret in fenced code,
  // and listKeymap bails out there too, so this can't steal their Enter.
  Prec.highest(keymap.of([{ key: "Enter", run: enter }])),
  EditorView.domEventHandlers({
    // Click below the document's last line when that line is a code block: the blank area under the card would otherwise
    // put the caret back on the block's last line. Clicks on the card itself (its bottom padding included) go through untouched
    mousedown(event, view) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
      const { state } = view;
      if (state.readOnly || !docEndsInFence(state)) return false;
      const last = view.lineBlockAt(state.doc.length);
      if (event.clientY <= view.documentTop + last.bottom) return false;
      const spec = exitFenceSpec(state, state.doc.length);
      if (!spec) return false;
      event.preventDefault();
      view.focus();
      view.dispatch(spec);
      return true;
    },
  }),
];
