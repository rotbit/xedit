/**
 * Changelog data: the site's /changelog page renders straight from this.
 *
 * Maintenance convention: every release (push to main) gets a new entry at the top with a bumped version, and
 * package.json's "version" is bumped to match (a test keeps them in sync). Bump the minor version when the release
 * brings a new feature, otherwise the patch version. Write plain language for users, not commit messages:
 * say "what you can do now / what got better", not which files changed. Pure refactors and internal tweaks go unlisted,
 * but a release made only of them still gets its version and a one-line entry.
 */

export type ChangeKind = "new" | "improved" | "fixed";

export const CHANGE_KIND_LABEL: Record<ChangeKind, string> = {
  new: "新功能",
  improved: "优化",
  fixed: "修复",
};

export interface ChangeItem {
  kind: ChangeKind;
  text: string;
  /** Features not yet open to everyone are flagged, so people don't go hunting for a missing entry point */
  beta?: boolean;
}

export interface ChangelogEntry {
  /** Semver "x.y.z", one per release; also the page anchor (v0.2.0) */
  version: string;
  /** YYYY-MM-DD release date; several releases can share a day */
  date: string;
  /** The one line most worth saying about this day */
  title: string;
  items: ChangeItem[];
}

/** Newest first */
export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "0.11.0",
    date: "2026-12-16",
    title: "第一次打开就知道从哪开始写",
    items: [
      {
        kind: "new",
        text: "第一次点「开始写作」会直接打开一篇简短的上手指南，跟着试一遍斜杠命令、双链和待办；指南可以随便改、随便删，删了也不会再冒出来",
      },
      {
        kind: "new",
        text: "还没有任何文章时，「今天」页顶部会出现「从这里开始」：新建空白文章、看上手指南、导入已有的 Markdown，一键进入；有了第一篇文章后自动消失",
      },
      {
        kind: "improved",
        text: "侧边栏搜索框下方常驻「新建文章」按钮，在任何页面都能一键新建；「今天」页右上角也能直接新建。「文件夹」旁的「＋」不再需要悬停才出现，触屏设备也能新建文件夹",
      },
      {
        kind: "improved",
        text: "文章右上角的「插入」「复制」「阅读 / 编辑」在宽屏下带上文字说明，不用再猜图标；空文章里的提示也改成告诉你按 / 可以插入标题、表格和待办",
      },
      {
        kind: "new",
        text: "正在写的文章会出现在地址栏里：刷新后还停在这篇，浏览器「后退」回到你来的列表，文章链接可以收藏，也能在两个标签页里各开一篇",
      },
      {
        kind: "new",
        text: "常用的文章可以置顶：右键文章或在文章右上角「⋯」里选「置顶」，它会出现在侧边栏「今天」下方的「置顶」区（置顶只保存在当前设备）",
      },
      {
        kind: "new",
        text: "设置 → 阅读与编辑 新增「正文字号」（小 / 标准 / 大）和「页面宽度」（窄 / 标准 / 宽 / 全宽），只影响写作区，不影响排版预览和导出",
      },
      {
        kind: "new",
        text: "新增快捷键一览：在设置里或命令面板（⌘⇧P）里打开「查看快捷键」，按你的系统显示 ⌘ 或 Ctrl",
      },
      {
        kind: "new",
        text: "可以一次导出全部文章：设置 → 数据 → 导出全部文章，打包成 .zip，按文件夹存放 Markdown 文件，随时把数据带走",
      },
      {
        kind: "improved",
        text: "未登录时侧边栏底部也有设置入口；「打开文件夹作为文库」缩短为「本地文件夹」，窄侧栏下不再被截断",
      },
      {
        kind: "improved",
        text: "新建空白文章后光标直接停在标题上，先起名再往下写；按回车跳到正文",
      },
    ],
  },
  {
    version: "0.10.2",
    date: "2026-12-02",
    title: "修复代码块在文末时光标出不来",
    items: [
      {
        kind: "fixed",
        text: "代码块是文档最后一块内容时，按 ↓ 或点击代码块下方空白处，会在下面新起一行，不再被困在代码块里；没写结尾 ``` 的代码块会自动补上",
      },
      {
        kind: "new",
        text: "在代码块里按 ⌘/Ctrl+Enter 可以直接跳出代码块，到它下面的一行继续写",
      },
      {
        kind: "improved",
        text: "输入 ``` 加语言名后按回车，会自动补好结尾的 ```，光标停在代码块里",
      },
    ],
  },
  {
    version: "0.10.1",
    date: "2026-11-23",
    title: "修复表格较多的文档里点不准光标",
    items: [
      {
        kind: "fixed",
        text: "文档里有表格时，表格下方的内容点击后光标会落到更靠下的行（表格越多偏得越远，文末甚至像“点了没反应”），现在点哪里光标就落在哪里",
      },
    ],
  },
  {
    version: "0.10.0",
    date: "2026-11-02",
    title: "拖动排序时其他条目会让位",
    items: [
      {
        kind: "improved",
        text: "侧边栏里拖动文档或文件夹、今日页里拖动待办调整顺序时，不再只显示一条插入线：经过的条目会平滑滑开让出位置，被拖的条目半透明地停在将要落下的位置，松手就落在那里",
      },
    ],
  },
  {
    version: "0.9.1",
    date: "2026-11-01",
    title: "表格工具栏不再挡住表头",
    items: [
      {
        kind: "fixed",
        text: "悬停表格时出现的工具栏原先压在表头最后一格上，现在浮在表格上方的外侧，不再遮住任何单元格",
      },
    ],
  },
  {
    version: "0.9.0",
    date: "2026-11-01",
    title: "表格直接在表格里改",
    items: [
      {
        kind: "new",
        text: "表格不再因为光标进入而展开成竖线源码：点进单元格就能直接改字，Tab / Shift+Tab 横向跳格，Enter 向下跳、在末行按 Enter 追加新行，Shift+Enter 在格内换行，Esc 退出表格",
      },
      {
        kind: "new",
        text: "鼠标悬停表格右上角出现工具栏：上下插行、删行、左右插列、删列、切换列对齐，需要时也能一键查看源码，光标离开后自动变回表格",
      },
      {
        kind: "improved",
        text: "在表格紧邻的行上按退格 / Delete 会进入最近的单元格，不会再把下一段误并进表格",
      },
    ],
  },
  {
    version: "0.8.1",
    date: "2026-11-01",
    title: "拖入的 CSV 表格立即渲染",
    items: [
      {
        kind: "fixed",
        text: "CSV 导入完成后光标停在表格里，表格会以源码形式展开；现在光标自动落到表格下一行，拖进去就直接看到渲染好的表格",
      },
    ],
  },
  {
    version: "0.8.0",
    date: "2026-11-01",
    title: "CSV 文件拖进编辑器直接变成表格",
    items: [
      {
        kind: "new",
        text: "把 .csv / .tsv 文件拖进或粘贴到编辑器，会在落点插入一张 Markdown 表格，第一行作表头；自动识别逗号、Tab、分号分隔，带引号的字段和单元格内换行也能正确处理",
      },
    ],
  },
  {
    version: "0.7.3",
    date: "2026-11-01",
    title: "彩色文字末尾回车不再把标签打散",
    items: [
      { kind: "fixed", text: "在设置了颜色的文字末尾按回车，换行会落到颜色之外，新一行恢复普通颜色；之前换行会被塞进颜色标签里，整段变成源码露出来。在彩色文字中间回车，两半各自保持颜色。" },
      { kind: "fixed", text: "标题下方的文件夹、保存状态、字数、时间这一行不再随输入左右跳动：保存状态移到了最后，数字改为等宽，整行固定一行。" },
    ],
  },
  {
    version: "0.7.2",
    date: "2026-11-01",
    title: "逾期的待办也能拖动排序",
    items: [
      { kind: "fixed", text: "今天页左栏里逾期的待办现在也可以上下拖动排序；之前日期一过，待办变成逾期后就拖不动了。" },
      { kind: "improved", text: "左栏待办按清单里的顺序显示，不再把逾期的强制排到最前，逾期状态仍由红色标签标出。" },
      { kind: "improved", text: "「本周已完成」和历史页的记录旁直接显示关联文章的名字，「接下来」里关联了文章的待办带一个小文档图标。" },
    ],
  },
  {
    version: "0.7.1",
    date: "2026-10-30",
    title: "已完成的待办也能点开文章",
    items: [
      { kind: "improved", text: "今天页「本周已完成」和历史页「已完成」里的条目，如果关联了文章或来自某篇文章，点一下就能打开那篇文章，之前打过勾的记录同样有效。" },
    ],
  },
  {
    version: "0.7.0",
    date: "2026-10-27",
    title: "历史页换新装",
    items: [
      { kind: "new", text: "月历格子按当天完成的数量染上深浅不同的青色底，哪几天最忙一眼就能看出来；格子里每条记录前多了小点，实心青点是已完成、空心圈是待办、红点是逾期。" },
      { kind: "new", text: "月份标题右侧新增本月摘要：完成了多少件、有记录的天数，以及连续完成的天数。" },
      { kind: "improved", text: "选中某一天后，右侧记录放到了白卡上，分成「已完成」和「未完成」两段，并显示每条的完成时间；日期旁多了「完成 / 总数」的小标签。" },
      { kind: "improved", text: "今天的日期改为青色圆底，选中的格子和周 / 月 / 年切换按钮也统一用了今天页的薄荷青。" },
    ],
  },
  {
    version: "0.6.2",
    date: "2026-10-27",
    title: "待办行悬停不再跳动",
    items: [{ kind: "fixed", text: "鼠标移到待办上时，操作按钮改为浮在行尾上方，正文和标签不再被挤得来回移动。" }],
  },
  {
    version: "0.6.1",
    date: "2026-10-27",
    title: "今天页卡片去阴影",
    items: [
      { kind: "improved", text: "今天页的待办卡片去掉了阴影，只留一圈细边，看起来更干净。" },
      { kind: "fixed", text: "窗口较窄时，待办标题不再被行尾的隐藏按钮挤成一行几个字，关联的文章名也能完整显示。" },
    ],
  },
  {
    version: "0.6.0",
    date: "2026-10-27",
    title: "今天页换新装",
    items: [
      { kind: "new", text: "今天页右上角多了「今日完成」进度环，勾掉几条、还剩几条一眼看清。" },
      {
        kind: "improved",
        text: "今天页整体换了新样子：待办清单放进白色卡片，完成、进度、排期统一用一抹薄荷青，「每天」「第 N 天」「逾期」变成小标签，关联的文章也更显眼。",
      },
      { kind: "improved", text: "右侧「接下来」里没有安排的日子直接写明「没有安排」，不再只是一个破折号；明天的标签也用青色标出。" },
    ],
  },
  {
    version: "0.5.0",
    date: "2026-10-27",
    title: "今日笔记，待办拖动排序",
    items: [
      {
        kind: "new",
        text: "新增「今日笔记」：今天页日期旁、新建菜单和命令面板都能一键打开当天的日记，第一次打开自动创建在「日记」分类，模板里有日记模板就按模板起稿。",
      },
      { kind: "new", text: "今天页的待办可以按住上下拖动排序，松手就落位；顺序存在待办清单里，各设备保持一致。" },
    ],
  },
  {
    version: "0.4.0",
    date: "2026-10-21",
    title: "官网讲清免费范围，新增与 Notion / Obsidian 的对比",
    items: [
      {
        kind: "new",
        text: "官网新增「免费范围」：不登录能用什么、登录后免费的云同步与各项限制、MCP 和 AI 审稿的费用由谁承担，以及三种存储方式的区别。",
      },
      { kind: "new", text: "官网新增与 Obsidian、Notion 的逐项对比，写明 xEdit 有什么、没有什么、什么时候选别家更合适。" },
      { kind: "improved", text: "产品定位统一为「免费、开源的 Markdown 写作与轻量笔记工具」，中英日三语页面与 README 同步更新。" },
    ],
  },
  {
    version: "0.3.0",
    date: "2026-10-20",
    title: "代码块一键复制",
    items: [
      { kind: "new", text: "代码块右上角新增「复制」按钮，点一下就复制整块代码，不带 ``` 围栏。" },
      {
        kind: "fixed",
        text: "拖选代码块时多扫到卡片上下的空行，复制出来也只有代码，不会再混进 ``` 和空行。",
      },
    ],
  },
  {
    version: "0.2.0",
    date: "2026-10-20",
    title: "代码块选中与复制更顺手，更新日志有了版本号",
    items: [
      {
        kind: "improved",
        text: "官网改版：重新定位为「本地优先的 Markdown 写作工具」，提供中文、英文、日文三种语言。",
      },
      {
        kind: "fixed",
        text: "在代码块里拖选时，选中高亮整齐地落在代码文字区域，不再错位、溢出卡片边框。",
      },
      {
        kind: "fixed",
        text: "在代码块里拖选复制，不会再把首尾的 ``` 围栏行一起复制进去。",
      },
      {
        kind: "fixed",
        text: "拖选文字的过程中格式工具条不再弹出挡住视线，松开鼠标后才出现；从下往上拖也能选到代码块第一行。",
      },
      { kind: "new", text: "更新日志标注版本号，之后每次发布都会递增并记录在这里。" },
    ],
  },
  {
    version: "0.1.10",
    date: "2026-09-23",
    title: "主题去掉文字背景渐变，适配公众号深色模式",
    items: [
      {
        kind: "fixed",
        text: "主题去掉文字背景渐变，复制到公众号不再触发「内容结构检测」的渐变提示，深色模式下高亮更清晰。",
      },
      {
        kind: "fixed",
        text: "链接转成的脚注上标不再触发公众号「行高小于字体大小」的检测提示。",
      },
      {
        kind: "fixed",
        text: "段落里夹着加粗、链接等行内元素时，复制到公众号不再误报「行高小于字体大小，可能导致文字重叠」；正文行高、字号也会完整带进公众号。",
      },
      {
        kind: "improved",
        text: "工作台顶栏的「新建文章」按钮改成轻量描边样式，和旁边的视图切换器风格统一。",
      },
    ],
  },
  {
    version: "0.1.9",
    date: "2026-09-20",
    title: "AI 文章审核上线内测，官网有了更新日志",
    items: [
      {
        kind: "new",
        beta: true,
        text: "AI 文章审核：AI 通读全文，把意见直接标在正文对应的句子上，右侧一栏意见卡，一键采纳、忽略，⌘Z 可撤回。",
      },
      {
        kind: "new",
        beta: true,
        text: "审核类型可多选：「表述审核」和「公众号合规审核」可以一起勾，一次审完、合成一份结果。",
      },
      {
        kind: "new",
        beta: true,
        text: "审核历史：每次审核的意见自动保存，关掉也不丢，随时翻出来回看，不用重新审一遍。",
      },
      {
        kind: "improved",
        beta: true,
        text: "「总评」改成宽幅阅读面板；AI 审稿过程中有明确的进度与耗时提示。",
      },
      {
        kind: "improved",
        text: "官网落地页改版：新的配色与版式，内容围绕干净的编辑器、13 套排版主题、AI 内容审核、一键发布公众号重写。",
      },
      { kind: "new", text: "官网新增「更新日志」页，以后每次更新都会记在这里。" },
      { kind: "new", text: "官网页脚加上了联系邮箱，问题与建议可以直接写信。" },
    ],
  },
  {
    version: "0.1.8",
    date: "2026-09-19",
    title: "文章封面，以及桌面端一键发送到公众号",
    items: [
      { kind: "new", text: "文章封面：封面存在文章里，在正文顶部直接渲染成与正文同宽的题图。" },
      { kind: "new", text: "设置封面支持从正文里选图、上传图片。" },
      { kind: "new", beta: true, text: "AI 生成封面：按文章标题套用固定的封面模板出图。" },
      {
        kind: "new",
        text: "Mac 客户端：「发送到公众号」把标题、正文和封面填进公众号草稿，默认只填好不保存，由你自己确认。",
      },
      { kind: "improved", text: "公众号不支持的视频会在草稿里留下醒目的黄色占位提醒，不会悄悄丢失。" },
      { kind: "improved", text: "品牌图标换成蓝 + 薄荷青双色的书页。" },
    ],
  },
  {
    version: "0.1.7",
    date: "2026-09-18",
    title: "数据可靠性与编辑性能",
    items: [
      { kind: "improved", text: "完全本地优先：文章先落在本机，云端只是同步目标；离线新建、弱网重试都不会产生重复文章。" },
      { kind: "improved", text: "长文打字、滚动更顺，编辑热路径上的重复计算被清掉了一批。" },
    ],
  },
  {
    version: "0.1.6",
    date: "2026-09-17",
    title: "编辑体验整体打磨",
    items: [
      { kind: "new", text: "成对符号自动补全，列表与表格里的回车 / Tab 更顺手，标题可折叠，支持行内公式与脚注。" },
      { kind: "improved", text: "带颜色的文字不再因为光标经过就摊开成源码。" },
      { kind: "fixed", text: "断网或服务器暂时不可达时不再被踢回未登录；登录有效期延长到一年。" },
      { kind: "fixed", text: "目录跳转落点不准、滑动一卡一卡的问题。" },
      { kind: "fixed", text: "编辑图片源码时图片会消失的问题。" },
    ],
  },
  {
    version: "0.1.5",
    date: "2026-09-16",
    title: "图片库重做，支持导入 Markdown",
    items: [
      { kind: "new", text: "图片库改成网格 + 右侧详情栏，记录图片尺寸，可按类型、是否被引用过滤。" },
      { kind: "new", text: "导入 Markdown 文件或整个文件夹。" },
      { kind: "improved", text: "即时渲染改为增量扫描，公式引擎只加载一次，长文编辑明显更快。" },
      { kind: "fixed", text: "导出 PDF 偶发空白、分享页轮询打断读者阅读的问题。" },
    ],
  },
  {
    version: "0.1.4",
    date: "2026-09-15",
    title: "微信扫码登录，侧栏向 Obsidian 看齐",
    items: [
      { kind: "new", text: "微信扫码登录。" },
      { kind: "new", text: "阅读模式左侧加了大纲导航，可收起。" },
      { kind: "improved", text: "侧栏文件树对齐 Obsidian 的使用习惯：文件夹顶格平铺、右键菜单、缩进引导线。" },
      { kind: "improved", text: "文档列表切换分类改为整体淡入，去掉逐行动画。" },
    ],
  },
  {
    version: "0.1.3",
    date: "2026-09-11",
    title: "新品牌标识，Mac 客户端标题栏",
    items: [
      { kind: "new", text: "全新 xEdit 字标与书页图标。" },
      { kind: "new", text: "一键复制菜单顶部显示当前排版主题，可就地切换。" },
      { kind: "new", text: "文档卡片视图改为按日期分组的时间流。" },
      { kind: "improved", text: "嵌套列表加缩进引导线，折行悬挂缩进；目录改为左上角折叠入口。" },
      { kind: "improved", text: "Mac 客户端：顶栏充当系统标题栏，可拖拽，给红绿灯留了位置。" },
    ],
  },
  {
    version: "0.1.2",
    date: "2026-09-07",
    title: "编辑器体验重做",
    items: [
      { kind: "new", text: "版式节奏重排，选中文字浮出格式工具条，输入 / 唤出斜杠菜单。" },
      { kind: "improved", text: "代码块改成随主题的卡片样式，语言用下拉选，不用手打。" },
    ],
  },
  {
    version: "0.1.1",
    date: "2026-08-08",
    title: "阅读模式与永久分享链接",
    items: [
      { kind: "new", text: "阅读模式：整块编辑区换成渲染后的成品，宽栏通读。" },
      { kind: "improved", text: "分享链接改为永久有效，阅读区加宽。" },
    ],
  },
  {
    version: "0.1.0",
    date: "2026-08-03",
    title: "字体颜色与拖拽排序",
    items: [
      { kind: "new", text: "工具栏加字体颜色，选中文字即可上色；同步飞书时颜色双向保留。" },
      { kind: "new", text: "侧栏文件夹与文章可以拖拽排序。" },
      { kind: "improved", text: "图片库改为滚动分页加载，切回来秒开。" },
    ],
  },
];

/** Current release version (the newest entry's) */
export const APP_VERSION = CHANGELOG[0].version;

/** "2026-09-20" → 「2026 年 9 月 20 日」 */
export function formatChangelogDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
}
