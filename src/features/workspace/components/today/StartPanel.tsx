"use client";

/**
 * "Start here" panel on the Today page, shown only while the library has no user-visible documents.
 * A new visitor otherwise lands on a to-do page with no editor and nothing pointing at writing; three tiles cover the ways in:
 * a blank document, the getting-started guide, or importing what they already have. It goes away for good once one document exists.
 * Exactly one tile is emphasized (solid accent chip): creating is the action we want, the other two are fallbacks.
 */
import { BookOpen, FileInput, FilePlus2 } from "lucide-react";
import { useLocale, useT } from "@/i18n/useT";
import { guideDoc } from "@/lib/guideDoc";
import type { Workspace } from "../../hooks/useWorkspace";

interface Tile {
  key: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  primary?: boolean;
  onClick: () => void;
}

export function StartPanel({ ws }: { ws: Workspace }) {
  const { docActions, dialogs, auth } = ws;
  const t = useT();
  const locale = useLocale();
  const busy = docActions.creating;

  const tiles: Tile[] = [
    {
      key: "new",
      icon: <FilePlus2 size={16} />,
      title: t("新建文章"),
      desc: t("空白页，直接开始写"),
      primary: true,
      onClick: () => void docActions.createDoc(),
    },
    {
      key: "guide",
      icon: <BookOpen size={16} />,
      title: t("看上手指南"),
      desc: t("3 分钟了解斜杠命令、双链和待办"),
      // Signed-in libraries already sync, so the guide shouldn't tell them their work only lives in this browser
      onClick: () => void docActions.createDoc(undefined, guideDoc(locale, !auth.localMode)),
    },
    {
      key: "import",
      icon: <FileInput size={16} />,
      title: t("导入已有文章"),
      desc: t("Markdown 文件或整个文件夹"),
      onClick: () => dialogs.openImport("file"),
    },
  ];

  return (
    <section className="mt-6" aria-labelledby="today-start-heading">
      <h2 id="today-start-heading" className="text-[13px] text-[var(--ink-soft)]">
        {t("从这里开始")}
      </h2>
      <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <button
            key={tile.key}
            type="button"
            // Both create tiles wait on the same in-flight create: a second click would make a duplicate cloud doc
            disabled={busy && tile.key !== "import"}
            // flex-col + items-start: a button centers its content vertically by default, which would push the chip down in a tile
            // whose description fits on one line while its neighbours wrap to two
            className="group flex cursor-pointer flex-col items-start rounded-xl border border-[var(--hairline)] bg-[var(--panel)] p-4 text-left transition-colors hover:border-[var(--hairline-strong)] hover:bg-[var(--accent-wash)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-soft)] disabled:cursor-default disabled:opacity-60"
            onClick={tile.onClick}
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                tile.primary
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : // The tile itself turns accent-wash on hover; flip the chip to panel so it doesn't dissolve into it
                    "bg-[var(--accent-wash)] text-[var(--accent)] group-hover:bg-[var(--panel)]"
              }`}
              aria-hidden
            >
              {tile.icon}
            </span>
            <span className="mt-3 block text-[13.5px] font-medium text-[var(--ink)]">{tile.title}</span>
            <span className="mt-0.5 block text-[12px] text-[var(--ink-faint)]">{tile.desc}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
