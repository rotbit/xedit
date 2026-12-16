"use client";

import dynamic from "next/dynamic";
import { Keyboard } from "lucide-react";
import { createDialogHost } from "@/hooks/useDialogHost";
import { useT } from "@/i18n/useT";
import { Modal } from "./Modal";

const host = createDialogHost<true, void>(undefined);

/** Open the 「快捷键」 cheat sheet (Settings → 通用, or 「查看快捷键」 in the command palette) */
export function openShortcuts(): void {
  void host.open(true);
}

/** Loaded on first open: the rows are read from the editor's keymap table, which pulls in CodeMirror */
const ShortcutsList = dynamic(() => import("./ShortcutsList"), { ssr: false });

/** Mounted once by the workspace (Home) */
export function ShortcutsHost() {
  const { state, close } = host.useHost();
  const t = useT();
  if (!state) return null;
  return (
    <Modal title={t("快捷键")} icon={<Keyboard size={15} />} width={720} maxHeight="86vh" onClose={() => close()}>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-2 pt-4">
        <ShortcutsList />
      </div>
    </Modal>
  );
}
