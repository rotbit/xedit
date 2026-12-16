// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { FORMAT_SHORTCUTS } from "@/lib/editor/shortcuts";
import { keyParts, rowKeys, shortcutGroups } from "@/lib/shortcutSheet";

describe("keyParts", () => {
  it("renders Apple modifiers on a Mac", () => {
    expect(keyParts("Mod-Shift-k", true)).toEqual(["⌘", "⇧", "K"]);
    expect(keyParts("Mod-Alt-1", true)).toEqual(["⌘", "⌥", "1"]);
    expect(keyParts("Ctrl-Alt-[", true)).toEqual(["⌃", "⌥", "["]);
    expect(keyParts("Mod-Enter", true)).toEqual(["⌘", "↩\uFE0E"]);
  });
  it("renders words elsewhere", () => {
    expect(keyParts("Mod-Shift-k", false)).toEqual(["Ctrl", "Shift", "K"]);
    expect(keyParts("Mod-Enter", false)).toEqual(["Ctrl", "Enter"]);
    expect(keyParts("F3", false)).toEqual(["F3"]);
    expect(keyParts("Mod-/", false)).toEqual(["Ctrl", "/"]);
  });
  it("keeps punctuation keys, including a trailing minus", () => {
    expect(keyParts("Mod-Shift-.", true)).toEqual(["⌘", "⇧", "."]);
    expect(keyParts("Mod--", false)).toEqual(["Ctrl", "-"]);
  });
});

describe("shortcutGroups", () => {
  it("lists exactly the editor's formatting keymap", () => {
    const fmt = shortcutGroups().find((g) => g.title === "格式");
    expect(fmt?.rows.map((r) => r.keys?.[0])).toEqual(FORMAT_SHORTCUTS.map((s) => s.key));
  });
  it("uses the Mac-specific binding where one exists", () => {
    const redo = shortcutGroups()
      .flatMap((g) => g.rows)
      .find((r) => r.label === "重做")!;
    expect(rowKeys(redo, true)).toEqual(["Mod-Shift-z"]);
    expect(rowKeys(redo, false)).toEqual(["Mod-y"]);
  });
  it("has no row without keys or a typed trigger", () => {
    for (const row of shortcutGroups().flatMap((g) => g.rows)) {
      expect(rowKeys(row, true).length > 0 || !!row.typed).toBe(true);
    }
  });
});
