"use client";

/**
 * The 「设置」 (Settings) page: a virtual view in the workspace (like Today / completed history), entered from the sidebar avatar menu.
 * Gathers user settings scattered around into one page: account, general (language / appearance / shortcuts), reading & editing,
 * AI content review, authorized apps, file list, data (export everything). Reachable logged out too (sidebar footer gear):
 * sections that need an account are hidden or replaced by a sign-in row then. Each item edits the original state directly (zustand store / ws.prefs / cookie /
 * localStorage); this page keeps no copy of its own, so changes elsewhere stay consistent here.
 */
import { useState } from "react";
import { openAuth } from "@/components/AuthDialog";
import { isDark, setDark } from "@/components/DarkToggle";
import { openShortcuts } from "@/components/ShortcutsDialog";
import { btnSecondary } from "@/components/Modal";
import { TypographyTuner } from "@/components/ThemePicker";
import { ReviewSettingsFields } from "@/features/review/ReviewSettings";
import { setLocale, type Locale } from "@/i18n/locale";
import { useLocale, useT } from "@/i18n/useT";
import { useCan } from "@/hooks/usePermissions";
import { useStore, type DocFontSize, type DocWidth } from "@/store/useStore";
import { exportAllDocs, useExportProgress } from "../../lib/exportAll";
import { signOutAndClear } from "../../lib/signOutAndClear";
import { SettingsConnections } from "./SettingsConnections";
import { LinkBtn, Row, Section, Seg, Switch } from "./SettingsParts";
import type { DocView } from "../../hooks/useSidebarPrefs";
import type { Workspace } from "../../hooks/useWorkspace";

/** Account: email, admin entry, sign out */
function AccountSection({ ws }: { ws: Workspace }) {
  const t = useT();
  const user = ws.auth.session?.user;
  return (
    <Section title={t("账号")}>
      <Row label={t("邮箱")}>
        <span className="text-[13px] text-[var(--ink-soft)]">{user?.email ?? user?.name ?? ""}</span>
      </Row>
      {user?.isAdmin ? (
        <Row label={t("管理后台")}>
          <a className={btnSecondary} href="/admin">
            {t("打开")}
          </a>
        </Row>
      ) : null}
      <div className="py-3">
        <button
          type="button"
          className="cursor-pointer text-[13.5px] text-red-600 hover:underline dark:text-red-400"
          onClick={() => signOutAndClear(t)}
        >
          {t("退出登录")}
        </button>
      </div>
    </Section>
  );
}

/** Logged out: the account section is just the way in (the sidebar footer has a login button too, but this is where people look) */
function SignInSection() {
  const t = useT();
  return (
    <Section title={t("账号")}>
      <Row label={t("登录同步到云端")} hint={t("登录后文章保存在云端，多台设备同步")}>
        <LinkBtn onClick={() => openAuth("login")}>{t("登录")}</LinkBtn>
      </Row>
    </Section>
  );
}

/** General: UI language, light / dark, the shortcut sheet */
function GeneralSection() {
  const t = useT();
  const locale = useLocale();
  // data-theme isn't in React state, so track it here and update on click
  const [dark, setDarkState] = useState(isDark);
  return (
    <Section title={t("通用")}>
      <Row label={t("语言")}>
        <Seg<Locale>
          value={locale}
          options={[
            // i18n-ignore language names aren't translated: people who can't read the current language still recognize their own
            { value: "zh", label: "中文" },
            { value: "en", label: "English" },
          ]}
          onChange={setLocale}
        />
      </Row>
      <Row label={t("外观")}>
        <Seg<"light" | "dark">
          value={dark ? "dark" : "light"}
          options={[
            { value: "light", label: t("日间") },
            { value: "dark", label: t("夜间") },
          ]}
          onChange={(v) => {
            setDark(v === "dark");
            setDarkState(v === "dark");
          }}
        />
      </Row>
      <Row label={t("快捷键")} hint={t("命令面板、格式和视图切换的按键")}>
        <LinkBtn onClick={openShortcuts}>{t("查看")}</LinkBtn>
      </Row>
    </Section>
  );
}

/** Reading & editing: export, split view, typography tweaks, custom CSS and theme entry */
function EditingSection() {
  const t = useT();
  const linkFootnote = useStore((s) => s.linkFootnote);
  const setLinkFootnote = useStore((s) => s.setLinkFootnote);
  const syncScroll = useStore((s) => s.syncScroll);
  const setSyncScroll = useStore((s) => s.setSyncScroll);
  const setCssDialogOpen = useStore((s) => s.setCssDialogOpen);
  const setThemeStudio = useStore((s) => s.setThemeStudio);
  const docFontSize = useStore((s) => s.docFontSize);
  const setDocFontSize = useStore((s) => s.setDocFontSize);
  const docWidth = useStore((s) => s.docWidth);
  const setDocWidth = useStore((s) => s.setDocWidth);
  return (
    <Section title={t("阅读与编辑")}>
      {/* The writing surface only: the themed preview / export keeps its own typography (排版主题 and the tuner below) */}
      <Row label={t("正文字号")} hint={t("编辑区的文字大小，不影响排版预览和导出")}>
        <Seg<DocFontSize>
          value={docFontSize}
          options={[
            { value: "s", label: t("小") },
            { value: "m", label: t("标准") },
            { value: "l", label: t("大") },
          ]}
          onChange={setDocFontSize}
        />
      </Row>
      <Row label={t("页面宽度")} hint={t("编辑区正文栏的宽度")}>
        <Seg<DocWidth>
          value={docWidth}
          options={[
            { value: "narrow", label: t("窄") },
            { value: "standard", label: t("标准") },
            { value: "wide", label: t("宽") },
            { value: "full", label: t("全宽") },
          ]}
          onChange={setDocWidth}
        />
      </Row>
      <Row label={t("外链转文末引用")} hint={t("导出时把正文里的链接改成文末引用")}>
        <Switch checked={linkFootnote} label={t("外链转文末引用")} onChange={setLinkFootnote} />
      </Row>
      <Row label={t("同步滚动")} hint={t("双屏时编辑区和预览一起滚")}>
        <Switch checked={syncScroll} label={t("同步滚动")} onChange={setSyncScroll} />
      </Row>
      {/* The slider component has its own px-3.5 horizontal padding (originally for the dropdown panel); offset it here to align with the left edge */}
      <TypographyTuner className="-mx-3.5 py-2" />
      <Row label={t("自定义 CSS")} hint={t("在所选主题之上追加自己的样式")}>
        <LinkBtn onClick={() => setCssDialogOpen(true)}>{t("编辑")}</LinkBtn>
      </Row>
      <Row label={t("排版主题")} hint={t("从现有主题出发调一套自己的")}>
        <LinkBtn onClick={() => setThemeStudio("new")}>{t("新建主题")}</LinkBtn>
      </Row>
    </Section>
  );
}

/** File list: default view, sidebar width */
function FilesSection({ ws }: { ws: Workspace }) {
  const t = useT();
  const { prefs } = ws;
  return (
    <Section title={t("文件列表")}>
      <Row label={t("默认视图")}>
        <Seg<DocView>
          value={prefs.docView}
          options={[
            { value: "card", label: t("时间流") },
            { value: "list", label: t("列表") },
          ]}
          onChange={prefs.switchDocView}
        />
      </Row>
      <Row label={t("侧栏宽度")} hint={t("拖动侧栏右缘可调宽")}>
        <LinkBtn onClick={prefs.resetSidebarWidth}>{t("恢复默认")}</LinkBtn>
      </Row>
    </Section>
  );
}

/** Data: take everything out (see lib/exportAll.ts for where each storage mode reads from) */
function DataSection({ ws }: { ws: Workspace }) {
  const t = useT();
  const progress = useExportProgress();
  return (
    <Section title={t("数据")}>
      <Row label={t("导出全部文章")} hint={t("打包成 .zip，按文件夹存放 Markdown 文件")}>
        <button
          type="button"
          className={`${btnSecondary} tabular-nums`}
          disabled={progress !== null}
          onClick={() => void exportAllDocs(ws.library.allDocs)}
        >
          {progress
            ? t("正在导出 {done} / {total}…", { done: progress.done, total: progress.total })
            : t("导出")}
        </button>
      </Row>
    </Section>
  );
}

export function SettingsView({ ws }: { ws: Workspace }) {
  const t = useT();
  // Account details, AI review (server-side model keys and quota) and authorized apps all need a signed-in account
  const loggedIn = ws.auth.loggedIn;
  const canReview = useCan("ai_review");
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[640px] px-6 pb-16 pt-9 sm:px-10">
        <h1 className="text-[30px] font-semibold leading-[1.15] tracking-tight">{t("设置")}</h1>
        <div className="mt-8 space-y-10">
          {loggedIn ? <AccountSection ws={ws} /> : ws.auth.localMode ? <SignInSection /> : null}
          <GeneralSection />
          <EditingSection />
          {loggedIn && canReview ? (
            <Section title={t("AI 内容审查")}>
              <div className="max-w-[420px] pt-3">
                <ReviewSettingsFields />
              </div>
            </Section>
          ) : null}
          {loggedIn ? <SettingsConnections /> : null}
          <FilesSection ws={ws} />
          <DataSection ws={ws} />
        </div>
      </div>
    </div>
  );
}
