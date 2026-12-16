"use client";

import { Fragment } from "react";
import { useT } from "@/i18n/useT";
import { IS_MAC } from "@/lib/platform";
import { keyParts, rowKeys, shortcutGroups, type ShortcutRow } from "@/lib/shortcutSheet";

const kbdCls =
  "inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[5px] border border-[var(--hairline-strong)] bg-[var(--paper)] px-1.5 font-sans text-[11px] leading-none tabular-nums text-[var(--ink-soft)]";

function Keys({ row }: { row: ShortcutRow }) {
  const t = useT();
  if (row.typed) {
    return <kbd className={`${kbdCls} whitespace-pre font-mono`}>{row.typed}</kbd>;
  }
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {rowKeys(row, IS_MAC).map((spec, i) => (
        <Fragment key={spec}>
          {i > 0 ? <span className="text-[11px] text-[var(--ink-faint)]">{t("或")}</span> : null}
          <span className="flex items-center gap-0.5">
            {keyParts(spec, IS_MAC).map((part, j) => (
              <kbd key={j} className={kbdCls}>
                {part}
              </kbd>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/** The sheet body; its own chunk because the formatting rows come from the editor keymap module (CodeMirror) */
export default function ShortcutsList() {
  const t = useT();
  return (
    // Two columns of groups on wide screens; break-inside keeps a group's rows together
    <div className="gap-x-10 sm:columns-2">
      {shortcutGroups().map((group) => (
        <section key={group.title} className="mb-5 break-inside-avoid">
          <h3 className="mb-1.5 text-[11px] font-medium text-[var(--ink-faint)]">{t(group.title)}</h3>
          <ul>
            {group.rows.map((row) => (
              <li
                key={row.label}
                className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] py-1.5 text-[12.5px] text-[var(--ink)] last:border-b-0"
              >
                <span className="min-w-0 truncate">{t(row.label)}</span>
                <Keys row={row} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
