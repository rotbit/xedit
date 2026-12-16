/**
 * The 「快捷键」 cheat sheet's content: every row is a binding that really exists, with a pointer to where it's bound.
 *
 * Formatting rows come straight from FORMAT_SHORTCUTS, the table the editor keymap itself is built from. The rest are bound by
 * handlers that aren't table-driven (capture-phase window listeners, CodeMirror's stock keymaps), so they're listed here by hand —
 * if you change one of those bindings, change its row:
 * - Home.tsx global keydown: ⌘⇧P command palette, ⌘O / ⌘P quick switcher
 * - hooks/useEditorViewMode.ts: ⌘E split preview, ⌘⇧E reading mode, ⌘/ source mode
 * - lib/editor/extensions.ts: Mod-s save, then @codemirror/commands historyKeymap (undo/redo) and @codemirror/search searchKeymap
 * - lib/editor/folding.ts: @codemirror/language foldKeymap
 * - lib/livePreview/fenceExit.ts: Mod-Enter leaves a code block
 * - lib/slashMenu.ts (`/`), lib/wikiLink/menu.ts (`[[`); `- [ ] ` is plain Markdown that live preview renders as a checkbox
 * Deliberately absent: there is no `@` date trigger, and 新建文章 / 折叠侧栏 have no key binding.
 */
import { tk } from "@/i18n/t";
import { FORMAT_SHORTCUTS } from "@/lib/editor/shortcuts";

export interface ShortcutRow {
  /** Chinese source text, rendered as t(label) */
  label: string;
  /** Alternative bindings as CodeMirror-style key specs ("Mod-Shift-p"); `mac` replaces them on Apple keyboards */
  keys?: string[];
  mac?: string[];
  /** A literal typed trigger instead of a key combo (`/`, `[[`) */
  typed?: string;
}

export interface ShortcutGroup {
  title: string;
  rows: ShortcutRow[];
}

export function shortcutGroups(): ShortcutGroup[] {
  return [
    {
      title: tk("通用"),
      rows: [
        { label: tk("命令面板"), keys: ["Mod-Shift-p"] },
        { label: tk("快速切换文章"), keys: ["Mod-o", "Mod-p"] },
        { label: tk("保存"), keys: ["Mod-s"] },
        { label: tk("撤销"), keys: ["Mod-z"] },
        { label: tk("重做"), keys: ["Mod-y"], mac: ["Mod-Shift-z"] },
      ],
    },
    {
      title: tk("格式"),
      rows: FORMAT_SHORTCUTS.map(({ key, label }) => ({ label, keys: [key] })),
    },
    {
      title: tk("编辑"),
      rows: [
        { label: tk("查找与替换"), keys: ["Mod-f"] },
        { label: tk("查找下一个"), keys: ["Mod-g", "F3"] },
        { label: tk("查找上一个"), keys: ["Mod-Shift-g", "Shift-F3"] },
        { label: tk("选中下一个相同内容"), keys: ["Mod-d"] },
        { label: tk("选中全部相同内容"), keys: ["Mod-Shift-l"] },
        { label: tk("跳出代码块"), keys: ["Mod-Enter"] },
        { label: tk("折叠当前标题"), keys: ["Ctrl-Shift-["], mac: ["Mod-Alt-["] },
        { label: tk("展开当前标题"), keys: ["Ctrl-Shift-]"], mac: ["Mod-Alt-]"] },
        { label: tk("全部折叠"), keys: ["Ctrl-Alt-["] },
        { label: tk("全部展开"), keys: ["Ctrl-Alt-]"] },
      ],
    },
    {
      title: tk("视图"),
      rows: [
        { label: tk("双屏预览"), keys: ["Mod-e"] },
        { label: tk("阅读模式"), keys: ["Mod-Shift-e"] },
        { label: tk("源码模式"), keys: ["Mod-/"] },
      ],
    },
    {
      title: tk("输入触发"),
      rows: [
        { label: tk("命令菜单"), typed: "/" },
        { label: tk("双链（引用其他文章）"), typed: "[[" },
        { label: tk("待办"), typed: "- [ ] " },
      ],
    },
  ];
}

const MAC_MOD: Record<string, string> = { Mod: "⌘", Cmd: "⌘", Meta: "⌘", Ctrl: "⌃", Alt: "⌥", Shift: "⇧" };
const PC_MOD: Record<string, string> = { Mod: "Ctrl", Ctrl: "Ctrl", Meta: "Win", Alt: "Alt", Shift: "Shift" };
const MAC_KEY: Record<string, string> = { Enter: "↩︎" } // U+FE0E: text presentation, or some systems draw the arrow as a colour emoji;

/** "Mod-Shift-k" → ["⌘", "⇧", "K"] on a Mac, ["Ctrl", "Shift", "K"] elsewhere: one <kbd> per part */
export function keyParts(spec: string, mac: boolean): string[] {
  // A trailing "-" would be the minus key itself; split only on separators that have a key after them
  const parts = spec.split(/-(?=.)/);
  const key = parts.pop() ?? "";
  const mods = parts.map((m) => (mac ? MAC_MOD[m] : PC_MOD[m]) ?? m);
  const shown = key.length === 1 ? key.toUpperCase() : mac ? (MAC_KEY[key] ?? key) : key;
  return [...mods, shown];
}

/** The specs that apply on this platform */
export function rowKeys(row: ShortcutRow, mac: boolean): string[] {
  return (mac && row.mac) || row.keys || [];
}
