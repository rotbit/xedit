import { describe, expect, it, vi } from "vitest";

// Same as buildDecorations.test.ts: @codemirror/view reads document.documentElement.style on load
vi.hoisted(() => {
  const doc = (globalThis as { document?: { documentElement?: unknown } }).document;
  if (doc && !doc.documentElement) doc.documentElement = { style: {} };
});

import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { EditorState, type TransactionSpec } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
import { docEndsInFence, exitFenceSpec, fenceAutoCloseSpec } from "@/lib/livePreview/fenceExit";
import { fenceAt } from "@/lib/livePreview/fenceKeys";

/** Same parser setup as the editor (GFM base); the tree is completed and picked up with an empty transaction */
function settle(state: EditorState): EditorState {
  ensureSyntaxTree(state, state.doc.length, 20_000);
  return state.update({}).state;
}

function makeState(doc: string, caret = doc.length): EditorState {
  return settle(
    EditorState.create({
      doc,
      selection: { anchor: caret },
      extensions: [markdown({ base: markdownLanguage })],
    })
  );
}

function apply(state: EditorState, spec: TransactionSpec | null): EditorState {
  expect(spec).not.toBeNull();
  return settle(state.update(spec!).state);
}

/** Resulting doc and caret, plus whether the caret is still inside a fenced block per the syntax tree */
function exitAt(doc: string, pos = doc.length, fresh = false) {
  const state = makeState(doc, pos);
  const next = apply(state, exitFenceSpec(state, pos, { fresh }));
  const head = next.selection.main.head;
  return { doc: next.doc.toString(), head, inFence: fenceAt(next, head) !== null, state: next };
}

describe("exitFenceSpec: unclosed block at the doc end", () => {
  it("``` with a language: appends the closing fence and a line below it", () => {
    const r = exitAt("```js\nfunction f() {\n}");
    expect(r.doc).toBe("```js\nfunction f() {\n}\n```\n");
    expect(r.head).toBe(r.doc.length);
    expect(r.inFence).toBe(false);
    const block = fenceAt(r.state, 0);
    expect(block?.closed).toBe(true);
  });

  it("~~~~ keeps the exact mark", () => {
    const r = exitAt("~~~~\ncode");
    expect(r.doc).toBe("~~~~\ncode\n~~~~\n");
    expect(r.inFence).toBe(false);
    expect(fenceAt(r.state, 0)?.closed).toBe(true);
  });

  it("indented opening fence: closing fence uses the same indentation", () => {
    const r = exitAt("  ```py\n  x = 1");
    expect(r.doc).toBe("  ```py\n  x = 1\n  ```\n");
    expect(r.inFence).toBe(false);
    expect(fenceAt(r.state, 2)?.closed).toBe(true);
  });

  it("inside a blockquote: closing fence carries the `> ` prefix", () => {
    const r = exitAt("> ```js\n> code");
    expect(r.doc).toBe("> ```js\n> code\n> ```\n");
    expect(r.inFence).toBe(false);
    expect(fenceAt(r.state, 2)?.closed).toBe(true);
  });

  it("inside a list item: the list marker becomes continuation indent", () => {
    const r = exitAt("- ```js\n  code");
    expect(r.doc).toBe("- ```js\n  code\n  ```\n");
    expect(r.inFence).toBe(false);
    expect(fenceAt(r.state, 2)?.closed).toBe(true);
  });

  it("lone opening line: becomes an empty closed block", () => {
    const r = exitAt("```js");
    expect(r.doc).toBe("```js\n```\n");
    expect(r.inFence).toBe(false);
    expect(fenceAt(r.state, 0)?.closed).toBe(true);
  });

  it("trailing blank lines (parsed as part of the block) end up below the closing fence", () => {
    // lezer extends an unclosed FencedCode to the doc end, blank lines included
    const state = makeState("```js\ncode\n\n\n");
    expect(docEndsInFence(state)).toBe(true);
    const r = exitAt("```js\ncode\n\n\n");
    expect(r.doc).toBe("```js\ncode\n```\n\n\n");
    expect(r.head).toBe("```js\ncode\n```\n".length);
    expect(r.inFence).toBe(false);
  });

  it("caret on an earlier line still exits from the block's end", () => {
    const r = exitAt("```js\na\nb", "```js\n".length);
    expect(r.doc).toBe("```js\na\nb\n```\n");
    expect(r.inFence).toBe(false);
  });
});

describe("exitFenceSpec: closed blocks", () => {
  it("closing fence is the doc's last line: appends a newline", () => {
    const r = exitAt("```js\ncode\n```");
    expect(r.doc).toBe("```js\ncode\n```\n");
    expect(r.head).toBe(r.doc.length);
    expect(r.inFence).toBe(false);
  });

  it("followed by a blank line: caret moves there, doc unchanged", () => {
    const doc = "```js\ncode\n```\n\ntext";
    const state = makeState(doc, 7);
    const spec = exitFenceSpec(state, 7);
    expect(spec?.changes).toBeUndefined();
    const r = exitAt(doc, 7);
    expect(r.doc).toBe(doc);
    expect(r.head).toBe("```js\ncode\n```\n".length);
    expect(r.inFence).toBe(false);
  });

  it("followed by text: caret to the start of that text", () => {
    const doc = "```js\ncode\n```\ntext";
    const r = exitAt(doc, 7);
    expect(r.doc).toBe(doc);
    expect(r.head).toBe("```js\ncode\n```\n".length);
  });

  it("followed by text with fresh (⌘Enter): opens an empty line right after the fence", () => {
    const r = exitAt("```js\ncode\n```\ntext", 7, true);
    expect(r.doc).toBe("```js\ncode\n```\n\ntext");
    expect(r.head).toBe("```js\ncode\n```\n".length);
    expect(r.inFence).toBe(false);
  });

  it("followed by a blank line with fresh: reuses the blank line", () => {
    const doc = "```js\ncode\n```\n\ntext";
    const r = exitAt(doc, 7, true);
    expect(r.doc).toBe(doc);
    expect(r.head).toBe("```js\ncode\n```\n".length);
  });

  it("caret outside any block: null", () => {
    const state = makeState("para\n\n```js\ncode\n```\n\nafter");
    expect(exitFenceSpec(state, 2)).toBeNull();
    expect(exitFenceSpec(state, state.doc.length)).toBeNull();
    expect(docEndsInFence(state)).toBe(false);
  });

  it("doc ending in a closed block plus newline doesn't count as ending in a fence", () => {
    expect(docEndsInFence(makeState("```js\ncode\n```\n"))).toBe(false);
    expect(docEndsInFence(makeState("```js\ncode\n```"))).toBe(true);
    expect(docEndsInFence(makeState("```js\ncode"))).toBe(true);
  });
});

describe("fenceAutoCloseSpec: Enter at the end of an opening fence", () => {
  function enterAt(doc: string, pos: number) {
    const state = makeState(doc, pos);
    const spec = fenceAutoCloseSpec(state, pos);
    if (!spec) return null;
    const next = apply(state, spec);
    return { doc: next.doc.toString(), head: next.selection.main.head, state: next };
  }

  it("opening line is the last line: adds an empty content line and the closing fence", () => {
    const r = enterAt("```js", 5);
    expect(r?.doc).toBe("```js\n\n```");
    expect(r?.head).toBe(6);
    const block = fenceAt(r!.state, r!.head);
    expect(block?.closed).toBe(true);
    expect(block?.contentFrom).toBe(6);
  });

  it("works after earlier content and with ~~~", () => {
    const r = enterAt("intro\n\n~~~", 10);
    expect(r?.doc).toBe("intro\n\n~~~\n\n~~~");
    expect(r?.head).toBe(11);
  });

  it("replaces trailing whitespace lines at the doc end", () => {
    const r = enterAt("```js\n  \n\n", 5);
    expect(r?.doc).toBe("```js\n\n```");
    expect(r?.head).toBe(6);
  });

  it("inside a blockquote: prefixes both new lines", () => {
    const r = enterAt("> ```js", 7);
    expect(r?.doc).toBe("> ```js\n> \n> ```");
    expect(r?.head).toBe(10);
    expect(fenceAt(r!.state, r!.head)?.closed).toBe(true);
  });

  it("doesn't fire when content follows", () => {
    expect(enterAt("```js\nexisting text", 5)).toBeNull();
  });

  it("doesn't fire on the closing fence of a closed block", () => {
    const doc = "```js\ncode\n```";
    expect(enterAt(doc, doc.length)).toBeNull();
  });

  it("doesn't fire on the opening line of a closed block", () => {
    expect(enterAt("```js\ncode\n```", 5)).toBeNull();
  });

  it("doesn't fire mid-line or outside a block", () => {
    expect(enterAt("```js", 3)).toBeNull();
    expect(enterAt("plain", 5)).toBeNull();
  });
});
