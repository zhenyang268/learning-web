# 阅读页视觉方案 v2：论文纸面 + 边注（2026-12-07）

> **用途**：交给另一个 agent 施工。这是**设计契约**，不是实现说明；所有数值可以直接落到
> `src/styles.css`，不必再问。读这一份就够，不需要翻聊天记录。
>
> **依据**：Tufte CSS 的边注/测宽（sidenote 放页边、正文 55%）、StyleKit「论文排版风」
> 的定理环境（零圆角、2px 墨线、12px 标签、三线表）、Typst `theorion` 的定理编号与
> 「不编号的题注」惯例。

---

## 0. 一句话方向

把现在的「卡片 + 全框 + 8px 圆角」换成**论文纸面**：圆角归零、分割只靠线、编号框做成
定理环境（左墨线 + 12px 标签 + 编号），右栏从「信息面板」改成**边注**（本页框目录 +
我的笔记）。全站不出现阴影、渐变、彩色底块。

## 1. 现状（施工前必须知道的）

- 已有 14 套主题 token（`cold/warm/paper/sepia` + Dark HC、One Dark、Dracula、Nord、
  Tokyo Night、Catppuccin、Solarized Dark、GitHub Dark、Light HC、Rosé Pine Dawn）。
- `#reader` 是唯一纸面容器（720px，40 汉字，16px/30px）。
- `:::box` 已能渲染成 `<figure class="callout">`；**工作树里已有 411 个框、覆盖 287 个
  单元**（未提交）。这次施工**不要动内容里的 `:::`**，只改它的外观。
- 右栏是 232px 固定面板：掌握度环、路线、依赖 chips、检验题、元信息；已有「右栏」开关。
- 编号框现在是：1px 边 + `--glass2` 淡底 + 8px 圆角 + 15/18 内边距 + 标题行分隔线。

**三个问题**（这条方案要解决的）：

1. 全框 + 圆角 + 淡底，一页出现两三次就像卡片墙，和「论文」气质冲突；
2. 右栏内容对读者价值低，却不能（默认）藏起来；
3. 编号每页从 01 起，跨节引用不了，也没有任何地方列出「本页有哪些框」。

## 2. 视觉规则（只允许这样）

| 维度 | 规则 | 不允许 |
|---|---|---|
| 圆角 | **正文与框一律 0**；只有交互控件（chip/按钮/输入）允许 4–6px | 卡片 8–20px 圆角 |
| 分割 | 1px 细线；重点块用 **2px 左墨线**（`var(--tx)`） | 四边全框 + 淡底 |
| 底色 | 纸面只有一层；框**不铺底**（Hover 也不铺） | 框内灰底、斑马纹 |
| 颜色 | 只有「编号/链接/当前项」用 accent；**唯一例外**：`data-kind="易错"` 用 `--err` 左线 | 彩色标题、渐变、发光 |
| 阴影 | 无 | 任何 `box-shadow` 装饰 |
| 字体 | 正文 PingFang 16/30；标签和编号 Menlo 11.5–12；代码 13.5/22 | 衬线正文、网络字体 |
| 层级 | 字号 + 字重 + 留白；**不靠颜色** | 彩色 h2/h3 |

## 3. 版面

```
┌─ 目录 192 ─┬──── 纸面 720 ────┬─ 边注 208 ─┐
│  sticky    │  40 汉字 / 16px  │  sticky    │
└────────────┴──────────────────┴────────────┘
```

- `main`：`grid-template-columns: 192px minmax(0,1fr) 208px`，`gap: 40px`，
  `max-width: 1280px`，左右 padding 24。
- `#reader`：`max-width: 720px`，`padding: 32px 40px`，`border: 1px solid var(--line)`，
  `border-radius: 0`，`margin-inline: auto`。
- `≤1240px`：单列（`grid-template-columns: minmax(0,1fr)`），左栏收进抽屉，边注落到正文
  下方；`body.aside-collapsed #aside { display: none }` 保持。
- 边注：`position: sticky; top: 72px; max-height: calc(100vh - 96px); overflow-y: auto;`
  字号 12.5/20，标题 11px mono、`letter-spacing: .08em`、`--tx2`。

## 4. 字号与间距（全站唯一一套）

| 角色 | 字号/行高 | 字重 | 上/下间距 | 备注 |
|---|---|---|---|---|
| h1（页头） | 27/36 | 600 | 0 / 16 | 编号用 mono 15px、`--tx2` |
| h2（一级节） | 20/32 | 600 | 40 / 12 | 上边框 1px `--line`，`padding-top: 16` |
| h3（二级节/词条） | 16.5/30 | 600 | 30 / 0 | 与正文同字号，只靠字重 |
| 正文 | 16/30 | 400 | 15 / 30 | 段距 = 1 行 |
| 小字（元信息/图注） | 11.5/16 | 400 | — | mono，`--tx2` |
| 代码块 | 13.5/22 | 400 | 30 / 30 | 1px 边、零圆角、`--code-bg` |

间距只用：6 / 10 / 15 / 22 / 30 / 40 / 60。不要出现 18、26、38 这类值。

## 5. 编号框（这次的重点）

DOM 契约不变（渲染层已经这么输出，**不要改 renderer**）：

```html
<figure class="callout" data-kind="判据">
  <figcaption><span class="callout-num">2.1</span><span class="callout-title">判据</span></figcaption>
  <div class="callout-body">…</div>
</figure>
```

CSS（覆盖现有 `.callout` 全部规则）：

```css
.callout {
  margin: 30px 0;
  padding: 2px 0 2px 18px;          /* 只有左线，不铺底、不套框 */
  border: 0;
  border-left: 2px solid var(--tx); /* 墨线：随主题的正文色 */
  background: none;
  border-radius: 0;
}

.callout[data-kind="易错"] {
  border-left-color: var(--err);    /* 全站唯一允许的彩色线 */
}

.callout > figcaption {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0 0 6px;
  padding: 0;
  border: 0;                        /* 去掉现在的标题分隔线 */
  font: 11.5px/16px var(--mono);
  color: var(--tx2);
  letter-spacing: .08em;
}

.callout-num {
  color: var(--tx2);                /* 编号不用强调色，和标签同层 */
  font-variant-numeric: tabular-nums;
}

.callout-title {
  font: 600 13px/20px var(--ui);
  color: var(--tx);
  letter-spacing: .02em;
}
```

- `data-kind` 由渲染层从标签映射：`易错 → 易错`，其余不写（默认墨线）。
  这需要在 `renderCallout` 里加一行 `data-kind`（唯一允许的 renderer 改动）。
- 框内**不再有标题分隔线**、不再有底色；`>` 与正文同宽。
- 编号：内容里写了 `:::box 2.1` 就用 `2.1`；没写则页内 `01/02`（保持现状）。

## 6. 三线表（书上的表）

```css
.mdtable table { border-collapse: collapse; }
.mdtable th {
  border: 0;
  border-top: 1.5px solid var(--tx);
  border-bottom: 1px solid var(--line2);
  padding: 8px 10px;
}
.mdtable td { border: 0; padding: 6px 10px; }
.mdtable tr:last-child td { border-bottom: 1.5px solid var(--tx); }
```

- **禁止**竖线、斑马纹、整格边框；数值列右对齐、`tabular-nums`。
- `.mdtable` 保留 `overflow-x: auto`；**不要**给 `td:first-child` 加 `white-space: nowrap`
  （会撑爆 4 列表，实测把末列压到 43px、行高 389px）。

## 7. 右栏改成「边注」

顺序（从上到下）：

1. **我的笔记**：`rows=8`，`font: 13px/20px var(--ui)`，`border-radius: 0`、1px 边、
   无底色；底栏「已保存 / 未保存」。放在第一块：私人批注是右栏最常用的入口。
2. **本页编号框**（新）：读当前页 DOM 里 `.callout` 的 `figcaption`，列出
   `01 判据` / `02 易错`；点击滚动到对应 `.callout`（`scrollIntoView({block:'start'})`，
   不改 hash）。没有框就整块不渲染。
3. **本页信息**：把掌握度、路线、依赖、检验题、元信息全部收进
   `<details class="sideinfo"><summary>本页信息</summary>…</details>`，**默认收起**。
   依赖 chips 超过 6 个的 `+N` 逻辑保留。

边框：边注不套卡片（`border: 0`），只用 `border-top: 1px solid var(--line)` 分块。

## 8. 响应式与打印

- `≤1240`：单列；边注在正文下方；**纸面不拉满轨道**，收到 720 居中（2026-12-14：
  1000–1240 视口下 16px 正文一行 55+ 汉字，读到行尾会丢行；收回 40 汉字测宽，
  与桌面同宽。宽度必须写 `width: 100%` + `max-width: 720`，只给 `max-width` 会让
  网格子项退成 fit-content 并顶破视口）；左栏抽屉沿用现有 `nav-open`。
  **折叠态只隐藏栏，不重排轨道**：「目录」(`nav-collapsed`) / 「右栏」(`aside-collapsed`)
  改 `grid-template-columns` 的规则只属于桌面三栏；窄屏若沿用 `192px 1fr`，
  左栏此时是 `display:none`，正文会被排进那条 192px 空列
  （2026-12-14 实测 1024：正文被压到 192px、右侧空出 744px）。
- `≤700`：纸面 `padding: 20px 18px`；顶栏保持现有压缩（3 行、logo 14px）。
- 行内公式比行宽时（390 实测会把布局视口撑到 487px），由 `#reader p/li { overflow-x: auto }`
  做**段落级**横向滚动：不改段落高度、不给正常段落加滚动条。
- 打印：沿用现有 `@media print`，新增 `.callout { border-left-color: #000 }`，
  `.callout[data-kind="易错"] { border-left-color: #000 }`。

## 9. 验收（施工完成必须过）

```bash
npm run check                 # 必须 exit 0（六站 DOM + guide）
npm run release               # 重出 7 份快照
```

截图（4 套主题 × 3 视口 × 2 页：math `#/AN01.1`、cs408 `#/DS01.1`）：

| 视口 | 必须满足 |
|---|---|
| 1440 | `docW = 1440`（无横向溢出）；纸面 720；正文 40 汉字；边注 208 |
| 1024 | 单列；纸面 720 居中；无横向溢出；边注在正文下方 |
| 1024 + 隐藏右栏 | 仍单列、纸面 720 居中；不得出现为左栏预留的 192px 空列 |
| 390 | 纸面 342；顶栏 3 行；框内文字不溢出 |

- 编号框：一页至多 2 个可见；单个框不超过一屏（≈800px）；`data-kind="易错"` 线为 `--err`。
- 对比度：`--tx/--tx2` 对 `--card` ≥4.5:1（14 套主题已有脚本可复用）。
- 边界：`:::` 写在代码块里不被当成框（已有单测样例）。

## 10. 施工顺序（一次提交一件事）

1. `styles.css`：tokens 不变 → 改 `.callout`、h2/h3、三线表、边注排版。
2. `src/renderers/markdown.ts`：`renderCallout` 加 `data-kind`（只此一行逻辑）。
3. `src/shell/aside.ts` + `src/app.ts`：边注「本页编号框」目录 + 信息折叠；
   保留笔记存储键 `learning-web:notes:v1`。
4. 截图逐套核对；不过关只调数值，不改结构。
5. `npm run check` → `npm run release` → 提交。

## 11. 禁止项

- 不加框架、不加依赖、不引网络字体/CDN。
- 不改内容措辞；只改容器外观（`json/` 里的 `:::` 保持原样）。
- 不做阴影、渐变、彩色底块、斑马纹、大圆角。
- 不把 `:::box` 做成卡片；不要把编号框做成右侧浮层。
- 不改 `#reader` 的 720px 测宽、不改 14 套主题的 token 名。

## 12. 交接备注

- 工作树里有 **411 个 `:::box`（287 个单元）未提交**，与本方案兼容，**保留**。
- `tools/apply-callouts.py` 是这批框的生成脚本，幂等（整单元已有框即跳过），施工时不要重跑。
- 上一轮把「整节包框」试过并回滚（框高 >1 屏）；不要回退成整节框。
- `styles.css` 里 `.mdtable td:first-child{white-space:nowrap}` 已删除，别加回来。
