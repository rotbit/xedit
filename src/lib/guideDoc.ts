/**
 * The "Getting started" guide: a short, editable document of things to try, created only on an explicit user action
 * (first entry into local writing with an empty library, or the start panel's 「看上手指南」 tile).
 *
 * Kept apart from welcomeDoc.ts on purpose: DEFAULT_MARKDOWN / WELCOME_TITLE there are a migration sentinel compared
 * by equality, so they must never change, while this content is free to evolve.
 * The body is document content, not UI copy, so it's picked per locale here instead of going through t():
 * once created it belongs to the user and must not change language under them.
 * Date tags use `@今天` / `@today` forms that lib/todos/dates recognizes in either language; relative tags are
 * re-resolved every day, so the sample to-dos keep showing up on Today until the user checks them off.
 */
import { getLocale, type Locale } from "@/i18n/locale";

// i18n-ignore document content, not UI copy
const ZH_TITLE = "xEdit 上手指南";

// i18n-ignore document content, not UI copy
const ZH_CONTENT = `这篇指南可以随便改、随便删。下面每一条都能直接上手试。

> [!tip] 先试这个
> 在任意空行输入 \`/\`，会弹出命令菜单：标题、表格、提示块、代码块都在里面。

## 写

- 选中一段文字，会浮出格式工具条；也可以直接写 **Markdown**，光标离开就渲染。
- 输入 \`[[\` 可以链接到另一篇文章，改了标题链接会跟着更新。
- 粘贴或拖入图片即可插入（登录后自动上传）。

## 待办

- [ ] 勾掉这一条试试 @今天
- [ ] 在任何文章里写的待办，都会汇总到左侧「今天」 @明天

## 发布和保存

- 右上角「复制」可以带排版一键粘贴到公众号、知乎；「…」里可以导出 PDF / Word / 长图。
{saving}

准备好了就点左侧的「新建文章」，开始你的第一篇。
`;

const EN_TITLE = "Getting started with xEdit";

const EN_CONTENT = `Feel free to edit or delete this guide. Everything below is something you can try right here.

> [!tip] Try this first
> Type \`/\` on any empty line to open the command menu: headings, tables, callouts and code blocks are all in there.

## Writing

- Select some text and a formatting toolbar pops up; or just write **Markdown**, which renders as soon as the cursor moves away.
- Type \`[[\` to link to another article; if its title changes, the link follows.
- Paste or drop an image to insert it (uploaded automatically once you sign in).

## To-dos

- [ ] Try checking this one off @today
- [ ] To-dos written in any article are collected under “Today” in the sidebar @tomorrow

## Publishing and saving

- “Copy” at the top right pastes into WeChat or Zhihu with formatting intact; the “…” menu exports PDF / Word / long images.
{saving}

When you’re ready, click “New Article” in the sidebar to start your first piece.
`;

/**
 * The "where are my articles" line depends on whether the reader is signed in: telling a signed-in user their work
 * only lives in this browser would be wrong (and alarming), so the {saving} slot is filled per audience.
 */
const SAVING: Record<Locale, { local: string; cloud: string }> = {
  zh: {
    // i18n-ignore document content, not UI copy
    local: "- 现在文章存在这台设备的浏览器里。登录后自动同步到云端，换设备也能接着写。",
    // i18n-ignore document content, not UI copy
    cloud: "- 文章会自动保存并同步到云端，换设备登录也能接着写。",
  },
  en: {
    local:
      "- For now your articles live in this browser on this device. Sign in to sync them to the cloud and keep writing on any device.",
    cloud: "- Articles save automatically and sync to the cloud, so you can keep writing on any device you sign in on.",
  },
};

const GUIDES: Record<Locale, { title: string; content: string }> = {
  zh: { title: ZH_TITLE, content: ZH_CONTENT },
  en: { title: EN_TITLE, content: EN_CONTENT },
};

/**
 * The guide in the given language (defaults to the current UI language).
 * @param signedIn Whether the reader's articles already sync to the cloud; picks the matching line about saving
 */
export function guideDoc(
  locale: Locale = getLocale(),
  signedIn = false
): { title: string; content: string } {
  const g = GUIDES[locale];
  const saving = SAVING[locale][signedIn ? "cloud" : "local"];
  return { title: g.title, content: g.content.replace("{saving}", saving) };
}
