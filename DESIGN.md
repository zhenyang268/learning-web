# learning-web — 设计

> **读者**：人 + 编码 agent ｜ **最后更新**：2026-09-22
> **本文放「设计」**：为什么这么分、契约长什么样、数据怎么流、A1 切片怎么验收。
> **规约不在这里** —— 硬规则、分级判据、红线一律看 `AGENTS.md`（入口文件），本文不重述。
>
> 真源约定（唯一一处定义，别处只引用）：
> - 硬规则与判据 → `AGENTS.md`
> - **内容 → 本仓 `json/` 等六个数据根 + `guide/`（2026-12-05 反转，D31）**
> - 语义边 → `graph/<chapter>.yaml`（本仓，见 `AGENTS.md` §3.4）
> - 进度与 Gate → `../dev-progress.md`
> - `../notebook/` 是**历史源**（只读，不再回写）；退场清单 → `docs/migration-notebook.md`

---

## 1. 决策记录

| # | 决策 | 理由 |
|---|---|---|
| D1 | **计算模块**的后端走 `learning-viz/python`（Flask `/api/viz/*`），本仓不自带相关后端 | 沿用父仓 `README.md` 的 `learning ← viz ← web` 三层；单一实现 |
| D2 | 前端 Vite + Vanilla TS，不上 React/Vue | 需要 HMR 调 Canvas/WebGL；单人维护，少一层心智模型 |
| D3 | 可视化计算按 `AGENTS.md` §2 的四问判据分级；**判据 Q1/Q2/Q3 命中即走后端** | 「后端算、前端看」；后端数据可 pytest 对拍 |
| D4 | 第一个切片只做 `A1`，但打穿整条链路（`.tex` → JSON → HTML → 外壳） | 防止全量铺开烂尾；A1 正是数学线 L1 当前所在 |
| D5 | 章节代号（`A1`、`G1.2`）作为路由 ID 与主键 | 绕开父仓 `AGENTS.md` 警告的 `§NN.N` 全局编号漂移 |
| **D6** | **笔记的转换链路整体放本仓 `build/`**（含 `filter_codename.py`、`build_graph.py`、`build_html.py`），不再有 `/api/notes/*` | standalone HTML 本就是纯静态产物、不经 Flask；放本仓不必为它拉起后端。**代价**：D1 的口径收窄为「计算模块走 viz」（AGENTS.md §10 Q2） |
| **D7** | 图谱语义边的真源放**本仓** `graph/<chapter>.yaml` | 与 `build/` 同仓迭代；脱节风险由 `notebook_commit` 校验兜住（AGENTS.md §3.4） |
| **D8** | 公式走**构建期 KaTeX 预渲染**（Node `katex.renderToString`），产物为静态 HTML | `pandoc --katex` 是客户端渲染且默认指向 CDN，与「离线 + 无闪烁 + 可搜 TeX」三项要求都不符（AGENTS.md §7 公式渲染） |
| **D9** | `json/` 词条库从三阶段人工流水线改为**全自动生成**（`TASKBOOK.md` 三 pass） | 人工阶段一正是「每问一次开一个 session」太慢的根源；生成物是可重建的构建产物，真源仍锚定 notebook |
| **D10** | §16.4 规则 5「不重述笔记」改为「生成物可重建：`tex_ref` 区间 + `notebook_commit` 锚定」 | JSON 是 notebook 的 max 版（原文 + 四问预答 + 可交互反例），不重述等于缺数据；可重建性由 pass 2 校验兜底 |
| **D11** | 语义边从「只能人工标注」改为「LLM 草拟 + 校验兜底（notebook_commit 比对、代号消失即失败、prereq 无环校验）」 | 197 个单元的边人工标注不可扩展；校验兜底把错误限制在可检出范围 |
| **D12** | web 外壳运行时 fetch `json/`（动态渲染），standalone 快照仍内联数据 | 改 JSON 秒级可见（开发回路）；`file://` 双击即开（分发）——两套产物两套契约 |
| **D13** | entry-card/v2：`content` 用 KaTeX、`tex_ref` 区间化 `{file, line_start, line_end}`、新增 `generated_by {model, date, reviewed}` 与 `probe` 类型、viz 三档状态机（无/前端直渲/留空待接）、直觉词条可挂 viz | 四问预答要可渲染就要公式与正文；多模型溯源与定向重审需要 `generated_by`；viz 分级避免前端硬啃后端级计算 |
| **D14** | P 篇（计算必修）特化：四问语义换装（quantifiers→适用条件表、反例→典型误用）、difficulty 从 tex 内嵌【必/熟/知】标记确定性提取、每个【必】小目 ≥1 道 probe、P10 决策树做交互词条 | P 篇是手算训练清单不是定理集，四问结构保留但语义必须适配；【必/熟/知】是比 ns-progress 更细的逐条真源 |
| **D15** | 无 `\subsubsection` 的文件（A3、D/E/F/L/M 全篇）以**整节为生成单元**（代号 `X#` 不带 `.k`）；subsection 无显式代号的文件（partN、de1–4、lie1–3）按**文件基名 + 全文件流水号**合成两级代号（`de1.1`、`lie2.3`），子目粒度优先 | 197 个单元必须全覆盖且代号只到两级；流水号合成的位移风险与 P 篇同源，由 `notebook_commit` 锚定兜底 |
| **D16** | LLM 调用走 **`codebuddy` CLI 直连多模型**（`deepseek-v4.1-flash` 批量生成 / `glm-5.3` 评审 / `kimi-k3-2` 仲裁），总控脚本 `build/orchestrate/pipeline.zsh`（现位于 `build/archive/`，见 D27）在 **WorkBuddy 之外的终端/tmux 运行**；WorkBuddy 会话内**禁止**嵌套执行 `codebuddy -p`（前台） | 实测（2026-09-24）：子 agent 通道只有 GLM-5.3（填其他型号名静默回退）；CLI `-p` 直连真实路由但嵌套进沙盒会假死且 `nohup+disown` 进程组必被回收。文件契约 + done 标记 + 外部总控是当时唯一稳定结构（后被 D17 补充） |
| **D17** | WorkBuddy 会话内执行用 **`codebuddy --bg` 托管后台会话 + transcript 回收**：pipeline.zsh 的 `wbdispatch/wbreview/wbcollect/wbstatus` 命令派发 `kb-<kind>-<code>` 命名的 `--bg` 会话，由 `build/orchestrate/collect_bg.py`（现位于 `build/archive/`，见 D27）从 `~/.workbuddy/projects/<cwd-slug>/<sessionId>.jsonl` 提取最后一条 assistant 输出落盘 | 实测（2026-09-24）：`--bg` 会话在沙盒里能跑完生成，但 `~/.workbuddy/logs/<name>.log` 恒 0 字节、`jobs/<id>/state.json` 的 state 常被误标 `failed`（进程被沙盒回收）——**transcript 是唯一可靠输出真源**，回收器按「PID 死活 + transcript 有无输出」判定，不信 state。D16 的前台禁令不变；外部终端 `batch*` 前台链路保留为备选（额度紧时两条路别同时跑） |

| **D18** | **双学科 = 同仓多入口**（`index.html` 数学 / `cs408.html` 408），数据根与语义边根完全分开；学科差异只出现在 `src/subjects.ts` 一张表里 | 若共用一个 hash 命名空间，`#/OS1.1` 与 `#/A1.3` 会迫使 `byCode` 全局唯一、字母块聚合混算、frontier 跨学科比较掌握度 —— 三处都要加学科维度且漏一处就串味。分入口后这三处**零改动**，代价只是多一个 HTML 与一个 3 行入口文件 |
| **D19** | **性能三条约定**：① 卡片 tab 懒渲染（首屏只拼 `.pane.on`）；② 阅读区分帧挂载（首卡同步、其余每帧 2 张，`renderToken` 防交错）；③ 公式缓存改有界 LRU（4000 条） | 实测（2026-10-30）全库首屏只需渲染 58.1% 的词条，最大的 A1.3 只需 18.6%；无上限的 `mathCache` 与 318 节点的侧栏整树重建是「浏览久了变卡」「点一下卡一下」的直接来源 |
| **D20** | viz 规格改**按需动态 import**（`viz/registry.ts` 只留 loader map，静态汇总迁 `viz/specs-all.ts` 供 Node 工具） | specs 源 237KB 全静态入主包，而多数单元不挂演示；拆包后主包 436KB → 350KB，specs 变成 2.5–25KB 的分包。**风险点**：Node 侧工具依赖静态汇总，所以 `specs-all.ts` 绝不能被浏览器入口 import（由 `check:viz` 的 loader/实现同步断言兜住） |
| **D21** | 单文件快照 `knowledge.html` 的内联数据改 **gzip + base64**，运行时用 `DecompressionStream` 解压（缺该能力时给明确文案，不白屏） | `file://` 不能 fetch，单文件无法按需取数据，只能压文本量：10.63MB → 4.35MB。实测这份语料（中文 + LaTeX）gzip 比只有 2.1–2.5:1，达不到当初估的 3.5:1，故预算由 4.2MB 修订为 4.5MB |

> **D12 复核（2026-10-30，方案 A）**：内容线已冻结（318/318，2026-09-25 收工），
> 「改 JSON 秒级可见」这条**从架构约束降级为开发期顺手** —— 它当初服务的是内容迭代，
> 该场景已两个月未发生。`json/` 的运行时角色保留，但理由变成「内容真源必须可达」，
> 不再是「内容天天在改」。据此定两种产物的定位：
> `dist/knowledge.html`（全内联）= **唯一分发物，双击即开**；
> `dist/index.html` / `cs408.html`（`type="module"` + 运行时 fetch）= **开发形态，必须 HTTP**。
> 「双击白屏」按打开错形态处理，不要再去修产物。
> 另：**`json/` 不得删除** —— 它是那 9.7MB 原创词条的唯一载体（tex 仅 5687 行，
> 直觉/反例/probe 均为生成物），等价于只读文件型数据库而非可重建的中间态。

| **D22** | **代号重排为三级可 Derive 体系**：`<域 2 字母><章 2 位>.<单元序>`（`AN03.2`），域 → 章 → 学习顺序全部由 `src/modules/taxonomy.ts` 的 `DOMAINS` 定义；旧代号整体废弃，留 `docs/codes-map-2026-10-30.md` 对照表供 `.tex` 同步 | 旧代号（A1/P3/de1/lie2/N9）是几次小任务各自加的，字母序既不是学习顺序也不是主题分组：侧栏 132 章平铺、看不出学科边界、318 个单元一次性入 DOM。代价是**一次性大迁移**（318 文件 / 318 词条 id / 1601 条 links / 56 个 yaml / 掌握度键），由 `tools/remap-codes.mjs` 统一完成并留痕 |
| **D23** | 派生依赖的先后判定**弃用字符串序**，改用 `cmpCode`（域序 → 章序 → 单元序） | 字符串序把 `CG` 排在 `EQ` 前、`MP` 排在 `NM` 前；重排后实测造出 5 节点环（PH09.1/PH22.1/PH24.1），环一出现拓扑序就覆盖不全（281/318），frontier 直接失效 |
| **D24** | 侧栏改**三层（域 → 章 → 单元）+ 单元懒渲染**；`<details>` 承载章，首次展开才插单元节点 | 318 个单元节点常驻 DOM，且每次掌握度变动都要整树重建 + 强制 reflow。改后首屏侧栏只有「当前章」的行数（通常 1–5 行），域/章进度条仍按全量元数据算，不依赖 DOM |
| **D25** | **总纲与切入点拆成两页**：`#graph` = 数学大观（四条主轴 / 两个出口 / 交叉点 / 五个切入点 / 四阶段），`#angles` = 原「现代分析学总纲 v3.0」 | 原 `syllabus.ts` 其实是作者选定的**一条**切入线（微积分 → 测度 → L^p → Sobolev），被误放在「总纲」位置。两者混在一起会让人以为「数学只有这一条路」 |

| **D27**（**已被 D31 取代**） | **生成线保留**（原「归档」撤回）：`build/` 的切片与生成脚本继续维护，用于「源改 → 重生成 `json/`」。当前代码在 `build/archive/`，需恢复到 `build/` 下可运行 | 原归档理由是「源不再需要」（旧 D26）+「人工校订会被覆盖」；现在源是 `.tex`，重生成是常态，这条线必须保留。`build/archive/` 内的历史版本可作实现参考 |
| **D26**（**已被 D31 取代**） | **`json/` 是 notebook 的构建产物**：每轮从 `.tex` 重新生成并覆盖，**改内容改源、不改 json**。`src.file` / `tex_ref` / `notebook_commit` 保留为溯源线索（`⌾ 溯源`） | 源始终是 `.tex`。早期按「解耦」定为唯一真源，但那样「改内容」与「重新生成」会互相打架；运行时不读笔记这一点不变（`src/` 只有 3 处显示），区别只在**谁是源** |

| **D28** | **正文导航三件套在渲染层补，不进数据**（2026-11-29）：页头面包屑（组 › 线/域 › 章）、页底「上一单元 / 下一单元」、长文档页内目录。阅读顺序由 `shell/sidebar.ts` 的 `readingOrder()` 从**侧栏同一套排序键**推出，`shell/pager.ts` 只负责渲染 | 三栏布局里正文只有「左侧目录」一条出路：读者读到底部要么滚回左栏、要么浏览器后退（直接离开站）。顺序若在 pager 里再写一份，会与目录出现两套答案 —— 所以 `readingOrder` 复用 `groupRank → domainRank/线序 → 章序 → 单元序` 并逐个注释对齐。页内目录用 `data-anchor` + `scrollIntoView` 而**不用** `<a href="#…">`：本站 hash 是路由，写锚点会被判成「尚未生成的单元」。章单元标题自带的代号（408 25 处 + 数一 22 处，如「DS01 绪论」）在 h1 里重复，剥在渲染层（`codes.ts` 的 `titleWithoutCode`）而不是改 json：那两个数据根是 `npm run import:docs` 的产物，改数据会被重导入冲掉 |
| **D29** | **跨站 `links` 渲染成真链接，不内联、不加载对方数据**（2026-12-05）：`links` 的目标若属于另一站点（数学 ↔ 工程数学 ↔ 工程线），`renderers/card.ts` 渲染为 `<a class="chip xsite" href="./emath.html#/CG08.2">`（快照里是 `knowledge-emath.html`），站点判定走 `subjects.ts` 的 `crossSiteLinkOf`（读 `content-map.json` 的 `lines[].site`）；`verify_kb.py` 把这类代号计入「跨站 links」而不是 CRIT | 数学站拆站（2026-11-17）后，数学站有 1560 条 `links` 指向搬家后的单元，页面渲染成灰色「·待生成」死按钮、内容审计报 1560 条 CRIT。内联对方正文会违反「两站互不加载对方数据」（D18）并让快照重复；只留死按钮等于把「搬走了」显示成「还没写」。目标站快照不在本目录时（单站重建）仍降级为不可点（`missing`），不造坏链接 |
| **D34** | **数值库 NL01–NL13 章并页**（2026-12-05）：每个 NL 章把 `library-know` 单元并进章页（NL01 进 `.0`，NL02–13 进 `.1`）；六字段条目变成章页内的六节；`meta.surveyIds` 保存被并单元的 `surveyId`，`verify_docs` 的覆盖判据按「单元 surveyId + 章页 surveyIds」取并集。NL14–18（bridges）保持独立 | 79 个 NL 六字段单元每条 30–100 字，一章 6–13 个薄页；用户要「完整内容」而不是 9 个 500 字页。合并后 emath 225→140 单元，NL02 一章 4.3k、NL03 8.3k；`check:emath` 140/140、8394 条断言 0 失败。代价：`--legacy-source` 的「一单元一条 surveyId」不再成立，覆盖判据改成并集 |
| **D35** | **视觉语言换成「纸面 + 细线 + 灰阶」，主题可切换**（2026-12-06）：`styles.css` 顶部 4 组命名 token（`cold` / `warm` / `paper` / `sepia`），由 `<html data-theme>` 选择；「跟随系统」由各入口 `<head>` 的内联脚本解析（不做 `prefers-color-scheme` 的 media query 副本）。正文 16px/30px 整数栅格、测宽 40rem（640px = 40 汉字）、七档字号、两档字重；`#reader` 是唯一纸面容器，页头/导读/正文共用一条左缘；分隔只保留「一级横线 + 特殊块左竖线」，不再给每节套框。删除极光背景（3 个 `blur(90px)` 圆球 + 26s 动画）与 header 的 `backdrop-filter`；青紫渐变、发光、渐变文字全部移除 | 可读性实测：正文 15px/26.25px、1440 视口下一行 51 汉字（舒适区 25–40）、段距 9px 只有行高 1/3、20+ 档字号中 12/12.5/13/13.5 四档扎堆、青色当文字色 50 处、导读小标题 13.5px 比正文还小。性能侧：极光 + 顶栏玻璃是全站唯一持续合成开销（每帧重采样），删除后视觉只损失一层雾。**放弃项**：保留极光只改参数（仍留持续合成成本）、每节套框（框中有框、正文再窄 40px）。**可逆性**：token 块与 `data-theme` 独立于结构，回退只需换回旧 `:root` 与 `@media`，不动 DOM/数据。**代价**：9 处注入点（7 个入口 HTML + standalone 2 个模板）、`renderCard` 与 `.tabs/.pane` 仍被 `tools/dom-harness.mjs:1690` 与 `build/state/card-xsite-check.mjs` 使用故保留、`--cyan` 等六色仍须给值（`src/viz/kit.ts` 读取） |
| **D40** | **阅读页 v2「论文纸面 + 边注」**（2026-12-07，按 `docs/reading-visual-spec.md` 施工）：① 版面 `192 / 1fr / 208`、`gap 40`、纸面 720、零圆角、32/40 内边距；② 编号框改成定理环境：只留 `2px 左墨线`（`--tx`）、不铺底、零圆角、`padding 2px 0 2px 18px`，标题 11.5 mono、编号 `--tx2`，`data-kind="易错"` 用 `--err`（全站唯一彩色线）；③ `.mdtable` 改三线表（1.5 / 1 / 1.5，无竖线无斑马纹），删掉 `td:first-child{nowrap}`（4 列表末列曾被压到 43px、行高 389px）；④ 右栏去卡片：笔记（rows 8）→ 本页编号框目录（读 DOM，点击滚动）→ 「本页信息」默认收起（掌握度/路线/依赖），检验题留在外面；⑤ 页内目录/页底导航/正文徽标/viz 的 8–20px 圆角收到 0–6px；收起态轨道宽校正为 208/192 | 用户反馈「右边边框没意义、不能藏」与「框要多但不能全框」，并要求一套可以直接交给别的 agent 的视觉方案。方案先写契约（`reading-visual-spec.md`）再施工，避免返工；施工后由只读评审按契约逐条核对，修掉 9 处偏差（表格 td 内边距、笔记 rows、收起态轨道宽、三处大圆角）。**取舍**：右栏顺序把「我的笔记」放第一块（私人批注最常用），契约同步改；检验题不折进「本页信息」，因为它是掌握度的唯一写入口。**放弃项**：整节包框（框高一屏、已回滚）、彩色分类（除易错外全部墨色） |
| **D47** | **真题 9 年 360 题补答案，导语改「先做再对」**（2026-12-14）：EX16–EX24 每题在题干下方插入 `**答案**：X`；答案取官方《试题参考答案》（xit.edu.cn PDF 等）与王道/csgraduates 答案表逐题双源核对（2022/2024 另加独立渠道，全部无冲突）；导语加「答案来源」，删掉「答案不在此处」。 | 用户「真题那里的解析和答案补充完善」。原页只有题干 + 思路/要点 + 坑，做完无法自查。**取舍**：只补字母、不动题干与思路；2021–2023 原页只有一句「要点」，2016–2020/2024 有思路+坑，解析深度按原文保留。**遗留**：2017 #19、2019 #25 上游回忆版本身缺题干/思路，只有答案；2024 #7 同源 PDF 的纯文本层 OCR 为 B、表格层为 D，取 D。**可逆**：删每题 `**答案**：X` 与导语一行即回退。 |
| **D46** | **计算专题 v2：统一骨架、答案化与硬伤修正**（2026-12-14）：15 页统一为「导语 → 一、这条线考什么 → 二、公式卡（给 / 求 / 公式 / 答案）→ 判据 → 易错 → 三、拔高详解（L2）→ 四、条件一变（L3）→ 五、自查」；每题「分步」由整段拆成逐条（保留 ① 编号）、「结果锚点」改为「答案」分条、公式卡拆成给/求两行；≤1240 纸面收回 720 居中（1000–1240 视口 976px 宽一行 55+ 汉字），公式卡用 `h3 + 列表` 左墨线成块。修正：DL47 L3-3 截断答案与第 5 条 NAT 判断（按映射粒度复用外网端口）、DL47 L2-3 快重传门限（⌊9/2⌋=4，不是 5）、DL45 两处未声明约定（抢占后时间片余量保留 / 同刻时间片到期先入队）、DM06 L3-3 原命题不成立（`|x|,|y|,|z|<1` 推不出该不等式，改为加 `|z-xy|<√((1-x²)(1-y²))` 并给反例）。 | 用户「内容质量不行 + 太乱了不清晰 + 完全不够用」：同一页两种小节顺序（DL46/47 判据/易错在拔高前）、「①…②…」整段、答案埋在长句里、内部路径与「本层不给答案」声明都在制造噪声。**取舍**：保留原题与数值（不重写题库），先把可扫读与答案确定做出来；每题完整手算中间量（逐格数字）仍需逐题补，不入本次。**可逆**：15 个 json 可从 `8f95daf5` 恢复。 |
| **D45** | **正文排版收紧与公式卡块化**（2026-12-13）：`docbody` 段落 15/30 → 12/22、列表 15/30 → 8/20、`li` 2px 且 `list-style-position:inside`（`li` 的 `overflow-x:auto` 会把 outside 圆点裁掉）；计算专题的 4 列公式表改成「题号 h3 + 给/求、公式、算例三条」的块。 | 574 视口实测：4 列卡表必横向滚动，且列表圆点消失（`overflow-x` 裁切）。**取舍**：保留表格会牺牲窄屏可读性；块化后单题 3 行能整屏读完，详细步骤仍在 L2/L3。**放弃项**：给表格固定列宽硬塞（公式会挤成多行）；全局去掉 `li` 滚动宿主（长公式会撑破纸面）。**可逆**：CSS 三条与卡片内容格式都可回退。 |
| **D44** | **收起目录后的正文锚定与速成页标题收敛**（2026-12-13）：`#reader` 由 `margin-inline:auto` 改为左缘锚定；`body.nav-collapsed` 下正文落在 x=84，与 `.frontier .inner` 同轴；速成页删除「考纲依据」占位、页名统一为「速成概述」、首节不再重复标题、「判据/易错」标题缩短。 | 实测 1400 视口：收起后正文从 x=332 跳到 216（居中随轨道变宽而左移），与横幅 x=84 不同轴，视觉像「收起把内容挪走了」。**取舍**：放弃「零跳变」的空列方案（正文会停在 x=124，仍差 40px），选与横幅同轴；正文宽度仍 720，不随收起放大，守住 40 汉字测宽。**可逆**：改回 `margin-inline:auto` 并恢复占位条目即可。 |
| **D43** | **拔高线改造成「计算专题」**（2026-12-13）：`DL41–DL47` / `DM01–DM08` 保留原章节与题线，归入新组 `examCalc`；每页顶部插入「公式卡（给什么 / 求什么 / 公式 / 算例）」表与一张解题路线 SVG，原 L2/L3 正文改题为「拔高详解」「条件一变」保留。 | 用户要「按公式给题干、求什么、拔高详解、配图」。**取舍**：不另建新页，直接改造现有拔高页（题线与详解已经按 6 题组织，重写会丢真题锚点）；公式卡只做索引，详细步骤仍在 L2/L3。**放弃项**：一页装下全部科目（40+ 题会失控）、交互式推导（用户明确不要交互）。**可逆**：删 `card.s01` 条目与 `examCalc` 映射即回退。 |
| **D42** | **速成页版面：图示先行 + 表格前置（2026-12-13）**：新增 `:::figure` 内联 SVG 容器（`src/renderers/markdown.ts` 的 `sanitizeSvg` + `src/styles.css` 的 `.md-figure`）；七个速成页重排为「本科速览（图 1 + 分章一句话表）→ 拿分点 → 得分计算全表（图 2 得分路径）→ 复杂计算 → 分章速读 → 对照补遗」；图示页（`#chart`）的四科/三科主干也换成同一批 SVG。 | 用户反馈「布局和格式不太好、要加图示、不要交互」。**取舍**：SVG 内联而不是图片文件（单文件快照、`file://`、14 套主题都不需要额外资源与第二份配色）；图只画主线与落点，正文仍在分章；表格前置让「查表做题」先于「读为什么」。**放弃项**：PNG/外链图（快照 404、暗色主题要两套）；交互式 viz（用户明确不要交互）。**可逆**：删掉 `:::figure` 分支与 `.md-figure` 样式即回退为纯文本。 |
| **D41** | **考研侧收敛为「详细分章 / 速成概述」两组 + 一页图示**（2026-12-13）：`CS408` / `MATH1` 用站点级 `domainTable` 把 `DS/CO/OS/NT/EX/DL`（数一 `HS/LA/PS/DM`）归 `exam408`/`exam1`，组标签改成「详细 · 408 分章」/「详细 · 数一 分章」；把 `QK/SY/GD` 归新组 `examQuick`（「速成 · 概述」）；2026-12-13 追加 `examCalc`（「计算专题」，见 D43）。新增 `#chart` 文档路由与 `Subject.chart`，只有两站有数据，顶栏出现「图示」入口；内容在 `src/content/chart-cs408.ts` / `chart-math1.ts`，用 Markdown 表格 + 围栏 ASCII + KaTeX 画。 | 用户明确「考研部分只剩课本详细分章 + 概述速成，另配一页图示」。**取舍**：真题留在详细组；拔高改为「计算专题」（D43），内容一个不删；速成页按得分组织（分值→题型→拿分点→得分计算全表），复杂计算只给一句入口并指向拔高。**放弃项**：引入图片/SVG 管线（独立入口、单文件快照与 `file://` 都要能看，图片会破坏内联）；把七页速成合并成一页（单页 5 万字、无法按科复习）。**可逆**：删掉 `domainTable` 与 `chart` 字段即回退到原分组与无图示按钮。 |
| **D39** | **全量铺段落级编号框**（2026-12-07）：`tools/apply-callouts.py` 扫六站，给 287 个单元加 411 个 `:::box` —— entry-card 取「结论/判据/注意/关键/定义…」开头的单段（30–320 字，每单元 ≤2）；doc-card 里 判据/关键结论/常见误解/不做什么 只框首段，易错/易错清单/细节与陷阱 整节框（节首是「错答一」这类并列条目，只框一条会割裂，实测踩过；细节与陷阱标「陷阱」，与易错区分），每页 ≤2、整节 >1600 字跳过。projects 的「不做什么」是大表格长节，不框（0 框）。只加容器不改字，编号页内自动。顺带删掉 `.mdtable td:first-child{white-space:nowrap}`（12-06 加的）：它把四列表首列撑到 503px、末列压到 43px、行高 389px | 用户要「把大段文本中间插入这些框」并选六站全量。**先试过整节包框**：statement/counterexample 整段包进去，框高 >1 屏、变成大色块，已 `git checkout` 回滚；再试「同类小节只框首段」，易错节被割成单条，也回滚。最终规则见左。**放弃项**：自动生成标题（沿用开头词作标签，不编新话）；`:::box` 嵌套；工程线表格节 |
| **D38** | **正文编号框 `:::box`**（2026-12-07）：`renderContent` 支持 `:::box [编号] [标题]` … `:::` 容器，渲染为 `<figure class="callout">`；编号规则：首段数字优先（对章节号），否则页内自动 01/02…；`RenderCtx.calloutSeq` 由 doc.ts（整页一个）与 card.ts（整单元一个）共享，跨词条连续；容器内正文递归走 `renderContent`，段落/列表/表格/公式/代码原样可用 | 用户要「把大段文本中间插入和代码块一样的框」，用于可读性与标号，但明确「不是全部套上」。**取舍**：不做全局卡片化（D33 已判定会变卡墙），只给显式容器加框；不做自动编号按节重置（编号会跨节跳回 01，反而难引用）。**放弃项**：`:::box` 内嵌 `:::box`（不解析嵌套，避免递归复杂度）；引用块/表格自动加框（作者不可控） |
| **D37** | **目录章行直达总览 + 右栏可收起并承载「我的笔记」**（2026-12-07）：① `renderChapter` 的 `summary` 带 `data-chapgoto`（本章第一个单元代号），点标题直接路由过去，右侧新增 `.chcaret`（`data-chaptoggle`）只做展开/收起；当前章仍由 `open = c === curChapter` 自动展开，所以「点章名」= 一次点击到总览。② 顶栏加 `data-asidetoggle`（▥ 右栏），`body.aside-collapsed` 让右栏退出网格（与左栏 `nav-collapsed` 对称），窄屏则直接 `display:none`。③ 右栏顶部加「我的笔记」：`textarea` 按单元代号存 `localStorage` 的 `learning-web:notes:v1`，输入 400ms 防抖 + 失焦落盘，存储失败明确显示「未保存」 | 用户反馈两点：章行点一次只展开、还要再点一次「总览」，是两次点击；右栏不能像左栏那样收起，且掌握度/依赖对他没意义。**取舍**：章名不再兼作展开开关（浏览同章其它单元改用右侧箭头），换来「去总览」一次点击；笔记只存本机、不进 json，因为它是私人批注而不是内容真源。**代价**：`NAV_MQ` 同步改成 1240 与 CSS 断点一致；`body.nav-collapsed` 的列宽从旧的 285 修正为 232 |
| **D36** | **主题扩到 14 套**（2026-12-07，D35 的增量）：暗色 10（冷灰 / 暖纸 / Dark HC / One Dark Pro / Dracula / Nord / Tokyo Night / Catppuccin Mocha / Solarized Dark / GitHub Dark）、亮色 4（纸白 / 米黄 / Light HC / Rosé Pine Dawn），下拉用 `<optgroup>` 按暗/亮分组；每套都过脚本体检：`--tx`/`--tx2`/`--accent` 对 `--card` ≥4.5:1，`--cyan` 等六个别名色必须给全（`src/viz/kit.ts` 读）。**等宽定为 Menlo**（VS Code macOS 默认字体，`ui-monospace` 即落到它）：代码块 13.5px/22px、`font-variant-ligatures: none`；行内 code `.92em`、行高继承正文 | 用户要求「按 VS Code 官方主题和插件第三方主题多加几套」，并明确「字体不用选择、VS Code 的字体看着舒服」。取舍：One Dark Pro 正文 6.57:1、Solarized Dark 4.86:1 是这批里最低的，保留原味但都过 AA；Solarized Dark 强调色由 `#268bd2` 提亮到 `#55a8d0`（原色 3.53:1 不够）。**放弃项**：字体选择器（做过黑体/宋体切换，用户不要，已撤）、打包中文字体（全量 8–10MB、子集 2MB，快照翻倍）、打包拉丁等宽（JetBrains Mono 42KB，跨到 Windows 时再加）、代码连字（会隐藏 `=>`、`!=` 的真实字符，教学场景不可接受） |
| **D33** | **entry-card 改连续阅读，卡片/tab 模式删除**（2026-12-05）：`renderReadingHtml` 按 `READ_ORDER` 把全部词条默认渲染进 DOM；不再生成 `.tabs` / `.pane` / 「更多」；限定词表、引用跳转、掌握度徽标、viz 槽保留。`renderCard` 不再被 `app.ts` 调用，卡片模式**没有开关**——用户明确「完全不需要卡片模式，想要也是删掉之后重新加回来」 | 实测数学 211 万字里 **55.4%** 在「更多」tab（工程数学 53.5%），读者默认看不到反例/证明/检验题；卡片把一篇完整文章切成 tab，正是「可读性不如 Markdown」的根因。改后六站 DOM 全绿：math 199/199、emath 225/225、cs408 160/160、math1 106/106、projects 265/265、english1 40/40；数学断言 13063 条 0 失败。代价：viz 从「卡内槽」改为「组尾槽」，DOM 验收台同步改断言；旧 `renderCard` 代码暂时保留但不再引用，后续可删 |
| **D32** | **工程线按可读性分页**（2026-12-05）：一个项目章默认一页（`.1` = OUTLINE + 全部 NOTES）；章内容 >30k 才保留分节，且每节 ≥600 字符、一个完整主题；导读/章节目录/怎么用/一句话收口/附录并入 `.1`；分组总览章整章一页；`project-extra` 保持独立页。判据与施工规则在 `CONTENT.md` §5.2.1 | 原导入器按 NOTES 的 `##` 机械切页，产生 504 个单元、81 个 <600 字符的薄页（25 字的「导读」、46 字的「一句话收口」），侧栏 20 页读一个项目，可读性不如 Markdown。合并后 504→265 单元，薄页 <600 只剩 7 个附录/收尾；DOM 断言 265/265 通过。**代价**：删除的单元代号不能再被链接引用（实测 projects 内 0 条 links 指向它们，guide/graph 只引用 `.1`） |
| **D31** | **内容真源反转为 web**（2026-12-05）：`json/`、`emath/json/`、`cs408/json/`、`kaoyan/json/`、`projects/json/`、`english1/json/` 与 `guide/` 是内容真源；`../notebook/` 降级为历史源（只读、不回写、不再重导入）。`src.file` / `tex_ref` / `notebook_commit` / `guide.source.note` 降级为历史溯源字段，新内容不依赖。**取代 D26/D27**；内容判据由 `CONTENT.md` 接管 | 2026-09 批量生成的内容从未审核（`reviewed: false` 3073 条），而 LEARNING.md 在 2026-11/12 新增了回答约束、三层骨架、顿悟点、反模式 16 条 —— 继续走「改 tex → 重导入」会让每次内容升级都被旧源覆盖，且 notebook 的批量产物质量不可保证。反转后改内容直接改 web，notebook 只留方法层与历史 `.tex`；代价是 `verify_docs` 的源一致性/无损判据、`write-provenance` 的 notebook 快照、guide 的 `noteSha` 都要拆（清单见 `docs/migration-notebook.md`） |
| **D30** | **考点页顶部的「本节讲解」只存指针**（2026-12-05）：考点 json 记 `meta.lecture_section = {unit, seq, title}`，章首 json 记 `meta.lecture.sections[i]`（与考纲考点一一对应，`import_kaoyan.py` 对不上直接退出）；考点页渲染时从**章首单元**的 `:lec-body` 里按 `seq` 切出那一节（`renderers/doc.ts` 的 `lectureSectionMarkdown`），不复制正文。对账在 `verify_docs.py`：两处指针必须指同一节 | 数一与 408 的知识讲解只有章讲义一层（`note/` 按 `BOUNDARY.md` 只写考法），读者点进考点只看到「考法 / 思路 / 坑」，得自己回章首页找对应节。把整章塞进每个考点 json 会让 json 翻倍、并与章讲义成为两份会漂移的副本；只存 `seq` 则漂移由 lint（讲义小节 == 考纲考点）与 verify_docs（指针一致）两处闸门挡住 |

> **D6 与旧的 `learning-viz/python/notes_pipeline/` 方案冲突，以后者为准已废弃。**
> 该目录及其 `DESIGN.md` 已从 `learning-viz` 移除；`learning-viz` 只保留计算模块的后端
> （Flask `/api/viz/*`）与本地渲染。

---

## 2. 数据流

```mermaid
graph LR
    subgraph L["learning · 内容真源（父仓）"]
      T["notebook/*.tex<br/>24 内容文件"]
    end
    subgraph W1["learning-web/build · 转换（本仓，Python）"]
      R["read_notebook.py<br/>路径解析 + provenance"]
      F["filter_codename.py<br/>代号 / 子编号 / 反链 / vizslot"]
      G["build_graph.py<br/>graph/*.yaml + .tex → graph.json"]
      H["build_html.py<br/>→ standalone HTML"]
    end
    subgraph W2["learning-web/src · 外壳（本仓，Vite+TS）"]
      S["shell/<br/>导航 · 路由 · 主题"]
      RD["renderers/<br/>doc · graph · plot2d"]
      Z["modules/<br/>注册表"]
    end
    subgraph V["learning-viz · 计算后端"]
      A["Flask /api/viz/&lt;module&gt;"]
    end
    T --> R --> F
    F --> G --> H
    F --> Z
    G --> RD
    H -->|双击即开| USER(["人"])
    RD --> Z
    S --> RD
    Z -->|仅 backend 模块| A
```

```
learning-web/
  build/
    verify_kb.py               # 内容校验器（npm run audit:content）—— 唯一还在用的脚本
    vendored/                  # KaTeX JS + CSS + 字体
    archive/                   # 生成线归档（D27）：切片/prefix/元信息/orchestrate/prompts/TASKBOOK
  docs/
    codes-map-2026-10-30.md    # 旧 → 新代号对照表（一次性迁移档案）
  graph/                       # 语义边真源（本仓）
    <chapter>.yaml
  src/                         # Vite + Vanilla TS
    shell/  renderers/  viz/  modules/  types.ts
  dist/                        # gitignore，可完全重建
    provenance.json
    notes/<code>.html          # 每节碎片
    graph/<chapter>.json
    graph/<chapter>.html       # standalone
  vite.config.ts
```

**两套产物互不依赖**：`build/` 出静态文件（离线可看），`src/` 出 web 外壳（要 dev server）。
先做 `build/`，能双击看到东西了再碰 Vite（`AGENTS.md` §12）。

> 2026-10-31 更新（D27）：`build/` 的静态产物（`notes/<code>.html`、`graph/<chapter>.json`）
> 已随生成线一起退役，现在只剩 `dist/knowledge.html` 这一份单文件快照由
> `tools/build-standalone.mjs`（Node，不是 Python）产出。

---

## 3. 溯源：`dist/provenance.json`

```json
{
  "notebook_repo": "/Users/apple/develop/learning",
  "notebook_commit": "66ce26a",
  "notebook_dirty": false,
  "built_at": "2026-09-22T17:20:00+08:00",
  "files": ["A_analysis.tex", "G_numeric.tex"],
  "pandoc_version": "3.x",
  "katex_version": "0.16.x",
  "converter_version": 1
}
```

用途有三，缺一不可：

1. **判断本仓产物是否比笔记旧** —— `notebook_dirty: true` 或 commit 变化即需重建；
2. **校验 `graph/*.yaml` 是否过期** —— 与 yaml 头部的 `notebook_commit` 比对，不一致要告警（`AGENTS.md` §3.1）；
3. **可复现** —— `converter_version` + `pandoc_version` + `katex_version` 三者固定，产物才可复现，
   也才能在 KaTeX 升级后定位「是哪一步改了排版」。

> **2026-11-17 口径**：生成者改为 `tools/write-provenance.mjs`（`npm run build` 的最后一步）。
> 原 Python 生成线 2026-10-31 退役后该文件**没有生成者**，字段随之收敛到当前实际存在的四项：
> `notebook_repo` / `notebook_commit` / `notebook_dirty` / `built_at`（外加 `generator`）。
> `pandoc_version` / `katex_version` / `converter_version` 属旧 Python 线，Node 线没有对应步骤，
> **不再写空值冒充**；`files` 固定为 `[]`（逐个文件出处已在各 `json` 的 `src.file` 里，不设第二份清单）。

---

## 4. 契约

### 4.1 通用规则

- 每个模块**独立契约 + `version`**（父仓 `README.md` 原则）。
- **必须批量**：一次返回整个参数区间，前端本地 scrub；拖滑块不得逐帧请求。
- 前端计算的模块**必须**带 `computedBy` 并在 UI 上标徽章（`AGENTS.md` §2.3）。
- 契约是**纯数据**：只有数字与字符串，不含函数、不含样式、不含绘制指令。
- **不向后不兼容地改**已定稿的 version（`AGENTS.md` §8 红线）。

### 4.2 消费方与数据源

| 模块 `source` | 取数方式 | 契约产出方 | 正确性保障 |
|---|---|---|---|
| `'frontend'` | 本地 TS 模块直接返回契约对象 | 本仓 `src/viz/*.ts` | 模块内 **invariant 自检** + UI 徽章 |
| `'backend'` | `GET /api/viz/<module>?<params>` | `learning-viz` | `learning-viz` 侧 pytest 对拍 |

两者返回**完全一致的 JSON**，所以迁移只改注册表的 `source` 一个字段（`AGENTS.md` §2.2）。

### 4.3 样例：`convergence-thm`（A1 切片，**前端**实现）

按 `AGENTS.md` §2 判据：Q1 父仓无实现、Q2 弱（∫f_n ≡ 1 显然）、Q3 无 → **前端**。

```json
{
  "module": "convergence-thm",
  "version": 1,
  "computedBy": "frontend",
  "params": { "mode": "bump", "n_min": 1, "n_max": 40 },
  "series": [
    { "n": 1,  "xs": [0, 1],        "ys": [1, 0],       "integral": 1.0 },
    { "n": 40, "xs": [0, 0.025, 1], "ys": [40, 40, 0],  "integral": 1.0 }
  ],
  "assumptions": { "nonneg": true, "monotone": false, "dominated": false },
  "verdict": { "mct": false, "dct": false, "fatou_holds": true },
  "note": "质量挤入宽 1/n、高 n 的尖峰；sup_n f_n 在原点附近无界，无可积控制函数"
}
```

三条必须遵守的约束（**不是建议**）：

1. **批量**：一次给 n ∈ [1,40] 全部序列，不是一条一条取。
2. **`assumptions` 与 `verdict` 由计算方算**，不是前端写死的文案 ——
   这样「假设检查」本身可以被断言（前端走 invariant 自检，后端走 pytest）。
3. **invariant 自检**：`bump` 模式下每条 series 的 `integral` 必须精确等于 1.0，
   偏差 > 1e-12 **抛错**，不静默画图（`AGENTS.md` §2.3）。

> **为什么 A1 切片选前端**：`A1.3`（三大收敛定理）与 `A1.4`（测度论基础）的演示
> 都是「抽掉一个假设看结论怎么失效」，是纯函数图像 + 离散对比，
> 命中判据 Q4，且父仓没有现成实现 —— 放前端才有零往返的拖拽手感。

### 4.4 后端契约的差异

`source: 'backend'` 时 JSON 结构与上例完全一致，只有两处不同：

- `computedBy: "backend"`；
- 取数走 `GET /api/viz/<module>?...`（`learning-viz` Flask，dev 下由 Vite proxy 转发）。

`A1.3`/`A1.4` 之外、命中判据 Q1/Q2/Q3 的模块（如 `G1.2` RK4 vs Verlet）一开始就走后端，
不存在「先前端后迁移」这一步。

---

## 5. A1 垂直切片：验收步骤

> 与 `AGENTS.md` §12 的开工顺序同源，这里只写**验收判据**。
> **每步完成后停下报告，不要连续执行。**

| # | 做什么 | 验收（可执行） |
|---|---|---|
| 1 | `uv add --dev pypandoc-binary`（落在**父仓** `pyproject.toml`） | `uv run python -c "import pypandoc; print(pypandoc.get_pandoc_version())"` 有输出 |
| 2 | `build/read_notebook.py` + `provenance.json` | `dist/provenance.json` 的 `notebook_commit` 与 `../notebook` 的 `git rev-parse --short HEAD` 一致；`notebook_dirty` 正确反映未提交改动 |
| 3 | `build/filter_codename.py`（正则 `[A-R]`）→ 转 A1 | 得到 `A1`、`A1.1`…`A1.5` 共 6 个节点且父链正确；`src.line` 与源文件 `grep` 对得上；**逐一目视比对** `tabular`（A1 内 3 张）/ `\boxed`（1 处）/ 公式上下标，不可只抽查一个 |
| 4 | 手写 `graph/A1.yaml` | 覆盖 A1 的 5 个小目；含 `tension` / `dual` 语义边；`prereq` 子图**无环**（能算出 frontier）；头部 `notebook_commit` 与步骤 2 一致 |
| 5 | `build/build_graph.py` | `dist/graph/A1.json` 里四类边齐全且可分辨；`prereq` 拓扑排序成功；节点 `code` 全部是两级代号 |
| 6 | `build/build_html.py` | `dist/graph/A1.html` **双击**（`file://`）即开：无白屏、无 console 报错、**网络面板无外部请求**（验证 §3.1 三条约束） |
| 7 | 此后才动 `src/`：shell → renderers → viz 注册表 | dev 下 `/api` 代理通；拖滑块**无网络请求**（批量已取回）；徽章与 `computedBy` 一致 |

**步骤 1–3 完成就应能在浏览器里看到一个公式**（打开的是一节 HTML 碎片），
不要等 7 步全做完。步骤 6 的 standalone HTML 是**第一个能拿给人看的东西**。

### 选 A1 的理由

1. `../learning-todo/ns-progress.md` 当前正卡在 **Vitali → Carathéodory → 积分四步构造**，
   恰好落在 `A1.4`；这三关是全篇最适合可视化的（外测度方盒覆盖、Vitali 等价类选择、简单函数逐步逼近）；
2. A1 是全篇地基（A 与 B 是两个根，其余章节全部依赖）；
3. 内容量适中（`A1` 共 5 个小目：A1.1 黎曼→A1.5 L^p），一周可见成果。

**做完切片，学习进度与工程产出是同一件事。**

---

## 6. 本文与 AGENTS.md 的边界

| 内容 | 放哪 | 理由 |
|---|---|---|
| 硬规则、四问判据、红线、命令、目录 | `AGENTS.md` | agent 每次都要遵守，必须短 |
| 决策记录（为什么这么分）、契约样例、数据流、验收判据 | 本文 | 只在动手改契约/渲染器时才读 |

`AGENTS.md` 只放「每次会话都要遵守的规约」；本文放「只在动手改某模块时才要看的」。
超过阈值就整节外移到本文，入口只留指针（阈值与现状见 `AGENTS.md` §11）。

---

## 7. 附录 A：2026-09-22 评审校正记录（C1–C9）

> 本文档体系落地时，起草稿依据的是**旧快照**。以下为实测校正，
> `AGENTS.md` 正文相应处标 `[校正 Cn]`，此处保留完整来龙去脉。

| # | 原文 | 实测 / 决定 | 影响 |
|---|---|---|---|
| C1 | 「全笔记 36 节，概念节点预计 250+」 | **24 个内容 `.tex`**（A–R 16 篇 + `partN` + `de1–4` + `lie1–3`）、**202 个 `\subsection`**、**162 个 `\subsubsection`**、`main.pdf` **112 页** | 节点规模按章节实测后再定，不要沿用「250+」 |
| C2 | `A1.1.3` / `A1.1.4` | **不存在三级代号**，只到 `X#.k`。三大收敛定理 = **`A1.3`**；σ-代数 / 外测度 / Vitali 全在 **`A1.4`**（A1 的第 4 个小目「测度论基础」） | 节点主键与路由直接错位 |
| C3 | R1「Python 3.14 缺 wheel」标 **高** | **实测解除**：`pypandoc-binary 1.17` 有 `py3-none-macosx_11_0_arm64.whl`（`py3-none` 纯标签）、`flask 3.1.3` = `py3-none-any`、`flask-caching 2.5.1` 需 `>=3.11` | 风险 **高 → 低**；**不要**为它改 `.python-version` |
| C4 | `\providecommand` 只加 `notebook/math/main.tex` | 要加**两处**：`notebook/math/main.tex` 与 `notebook/math/bridges/main.tex`（后者可独立编译） | 子文档编译报 `Undefined control sequence` |
| C5 | 「Python 一律走父仓的 uv 环境」 | 已实测成立：在 `learning-web/` 下 `uv run` **向上发现父仓项目**，用 `~/develop/learning/.venv`。故 `uv add` 写进**父仓** `pyproject.toml` + `uv.lock`，本仓不建自己的 `pyproject.toml` | 依赖提交要在**父仓**做 |
| C6 | `vendored/` = KaTeX CSS + 字体 | 若走客户端渲染还需 **`katex.min.js`**，且**首屏会闪一次**；`pandoc --katex` **不是**服务端渲染 | 触发决策 D8（构建期预渲染） |
| C7 | R3 三类结构一起点名 | A1 段内实测 **3 张 `tabular`（均 `L{}` 定宽列）+ 1 处 `\boxed`**；**`\xrightarrow` 不在 A1**，集中在 `C_partial`(7)、`de4`(8) 与 `P`/`Q`/`lie1–3`(各 1) | 目视比对要**按章分摊**到这些文件 |
| C8 | §10 问题 Q1：语义边放父仓 | **已决：本仓** `graph/<chapter>.yaml` | 原文「为什么放父仓」的论证整体反转 |
| C9 | §10 问题 Q2：build 脚本放哪 | **已决：本仓 `build/`** | 与 D1「统一后端」有张力，口径已收窄 |

---

## 8. 节点数据结构与掌握度

### 8.1 接口定义

```ts
interface ConceptNode {
  id: string;                    // 'sigma-alg'
  code: string;                  // 'A1.4'  ← filter 从 .tex 抽取（两级，见 AGENTS.md §1.3）
  src: { file: string; line: number };   // 反查真源
  title: string;
  question: string;              // 「在解决什么」—— 必填，不可留空
  difficulty: 'green'|'yellow'|'red';   // 内容难度，来自 ns-progress
  mastery: 0|1|2|3|4|5;          // 掌握度，与难度**正交**
  edges: {
    prereq: string[]; tension: string[];
    dual: string[]; applies: string[];
  };
  probes: Probe[];
  viz?: { module: string; source: 'frontend'|'backend'; version: number };
}

interface Probe {
  level: 1|2|3|4|5;
  text: string;                  // 可操作的检验问句
  viz?: string;                  // 关联的演示模块
  status: 'todo'|'done';
}
```

### 8.2 四类边

| 边类型 | 语义 | 是否允许成环 | 用途 |
|---|---|---|---|
| `prereq` | 学习顺序 | **必须无环**（否则算不出 frontier） | 「今天该学什么」 |
| `tension` | 反例 / 约束冲突 | **允许且常见** | 闭环视图 |
| `dual` | 对偶路径（自顶向下 ↔ 自底向上） | 允许 | 闭环视图 |
| `applies` | 下游应用 | 允许 | 反向链接 |

`prereq` 与其余三类混在一张有向图里，拓扑排序与 frontier 计算即失效。
渲染时用颜色 + 线型区分，可分别开关。

### 8.3 掌握度分级（可操作判据）

`difficulty` 是**内容有多难**，`mastery` 是**你学到哪一级**，两者正交，UI 必须同时编码。

| 级 | 判据 | 检验方式 |
|---|---|---|
| **L0** | 未接触，名词不认识 | — |
| **L1** | 能复述定义 | 填空 |
| **L2** | 能说动机（为什么是这三条） | 口述 |
| **L3** | **能给反例 / 指出约束为何不能更强或更弱** | 交互演示 |
| **L4** | 能证明 | 手写 |
| **L5** | 能连接下游（这块支撑了什么） | 说出依赖它的结论 |

**L3 是分水岭**：反例是主动构造的知识，不是被动接收的，也是前端唯一能大幅超越 PDF 的地方。

> **产品取向由此确定**：以「反例 / 失效演示」为一等公民，不以「定义 / 定理」为一等公民。
> 这是与 Obsidian / Notion / mdBook 的根本分野 —— 它们假设内容是静态文本，
> 而本仓内容里最值钱的部分是「这个约束为什么不能更强 / 更弱」。

### 8.4 frontier 计算

```
frontier = { n | n.mastery < 3 且 n 的所有 prereq 满足 mastery >= 3 }
下一步   = frontier 按拓扑序取第一个
```

「今天该学什么」是**算出来的**，不是写死的 —— 这样它永远不会与掌握度状态脱节。

---

## 9. 规模与呈现

### 9.1 standalone HTML 的三条硬约束

`file://` 协议下浏览器限制严格，**三条全中会直接白屏**：

| 约束 | 原因 | 做法 |
|---|---|---|
| **不能 fetch 本地文件** | `file://` 跨源被拦 | 数据以 `<script type="application/json" id="graph-data">` **内联** |
| **不能用 ES module** | `type="module"` 在 `file://` 下受 CORS 限制 | 构建产物用 IIFE，不用 `import` |
| **不能用 CDN** | 断网即废；父仓要求产物本地化 | KaTeX / Mermaid / 图表库全部内联或 vendored |

> Vite 用 `build.lib` + inline 插件产出单文件；或构建时手写模板注入 JSON。
> **不要**指望「本地起个 server 就好了」—— standalone 的价值就在于双击即开。

### 9.2 三层语义缩放

全笔记实测 **202 个 `\subsection`、162 个 `\subsubsection`**（见 §7 的 C1），
概念节点数按章节实测后再定。一次性全画必卡且不可读：

| 层级 | 显示 | 触发 |
|---|---|---|
| 全局 | 只显示 A–R 字母块 + 进度色 | 默认 |
| 章节 | 展开该节的概念节点 + 四类边 | 点击字母块 / 指定 `--chapter` |
| 节点 | 探针、源文件行号、挂载的演示 | 点击节点 |

**生成命令按章节切分**：`build.py --chapter A1`，不默认全量。

### 9.3 实测规模与性能判据（2026-10-30）

| 指标 | 改动前 | 改动后 | 量法 |
|---|---|---|---|
| 首屏渲染词条占比 | 100% | **58.1%**（A1.3 仅 18.6%） | 按 tab 分组统计 `statement` 组 / 全部 |
| 切换单元首卡时延 | — | 96–139ms | `dom-harness` 的 `runRace` 打点（jsdom） |
| 切换单元全部就绪 | — | 560–1015ms | 同上（**jsdom 口径**，真浏览器另测） |
| 主包（含 KaTeX） | 436KB | **350KB** | `vite build` 输出 |
| 分包（specs） | 全在主包 | 2.5–25KB × 12 | 同上 |
| `dist/assets` 字体 | 1.02MB（woff2+woff+ttf） | **250KB**（仅 woff2） | `du -sh dist/assets` |
| `knowledge.html` | 10.63MB | **4.35MB** | 构建日志 |
| 掌握度点击的侧栏 DOM 变更 | 318 节点整树重建 | **≤3 节点** | `dom-harness` 的 MutationObserver 断言 |

> **时延阈值按 jsdom 口径放宽**（首卡 400ms / 全部就绪 1600ms）：jsdom 没有真实排版引擎、
> 单元 JSON 走磁盘同步读，同一份代码连跑三次能差 2.5 倍。它只当**回归护栏**；
> 真浏览器预算仍是首卡 200ms / 全部 800ms。

---

## 10. 语义边真源：取舍、校验与字段

### 10.1 三条缓解细则（`AGENTS.md` §3.1 的展开）

1. 每份 `graph/<chapter>.yaml` 头部记 `notebook_commit`（建立该文件时的 `../notebook` HEAD）；
2. `build_graph.py` 把该值与 `dist/provenance.json` 的 `notebook_commit` 比对，
   不一致即**告警并拒绝静默通过**（提示「语义边可能过期，请复核」）；
3. 该 yaml 覆盖的章节代号若在 `.tex` 里消失/改名，**构建直接失败**，不降级。

### 10.2 为什么放本仓（与备选方案的取舍）

| 方案 | 好处 | 代价 |
|---|---|---|
| 父仓 `../notebook/graph/` | 与笔记同步演化，天然不漂移 | 改图谱要跨仓提交；`notebook/` 会混入「构建元数据」 |
| **本仓 `graph/`（已选）** | 与 `build/` 同仓迭代，改起来顺手 | `.tex` 改了、本仓可能忘了改 → 由 §10.1 兜住 |

### 10.3 yaml 字段样例

```yaml
# graph/A1.yaml
chapter: A1
notebook_commit: 66ce26a        # 建这份 yaml 时 ../notebook 的 HEAD（§10.1 用于校验）
nodes:
  - id: sigma-alg
    code: A1.4                  # 只到两级（A1 的第 4 个小目「测度论基础」）
    title: σ-代数
    question: 为什么不能对 R 的所有子集都定义「长度」？
    difficulty: green           # 沿用 ns-progress 的 green/yellow/red
    probes:
      - level: 1
        text: 写出三条性质
      - level: 3
        text: 若对任意并封闭会退化为什么
        viz: sigma-alg-degenerate
edges:
  - { from: four-constraints, to: sigma-alg, kind: prereq }
  - { from: vitali, to: sigma-alg, kind: tension }
  - { from: caratheodory-sigma, to: sigma-alg, kind: dual }
```

---

## 11. 判据的应用

### 11.1 逐模块判据结论

| 演示 | 判据 Q1 | Q2 | Q3 | 结论 |
|---|---|---|---|---|
| `A1.3` 三大收敛定理反例 | 无 | 弱（∫f_n ≡ 1 显然） | 无 | **前端** |
| `A1.4` 外测度方盒覆盖 | 无 | 无 | 无 | **前端** |
| `B1.2` Rodrigues 公式 | **有** `core/rotate.hpp` | — | — | **后端** |
| `G1.2` RK4 vs Verlet 能量漂移 | **有**（`plan.md` 阶段 1） | **是** | **是** | **后端** |
| `H4` 重要性采样方差 | 无（暂无） | 弱 | 无 | **前端起步**，C++ 加采样器后迁移 |
| `I` 流体力学全部 | 部分有 | 是 | 是 | **后端** |

### 11.2 前端计算的严谨性细则

前端算的数值**没有 pytest 对拍**，必须显式补偿：

1. 每个前端计算模块内置 **invariant 自检**（如 `bump` 模式下 `∫f_n ≡ 1` 必须精确成立，
   偏差 > 1e-12 直接抛错，不要静默画错图）；
2. 契约响应带 `"computedBy": "frontend"`，渲染时在角上标一枚 `前端计算·未对拍` 徽标；
3. 涉及数学结论的数值一律走后端 —— 见 `AGENTS.md` §2 判据 Q2。

### 11.3 迁移只改一个字段

```ts
const src = REGISTRY[module].source;   // 'frontend' | 'backend'
const data = src === 'frontend'
  ? await localCompute(module, params)          // 返回同一 schema
  : await fetch(`/api/viz/${module}?${qs}`);    // 返回同一 schema
```

**契约 schema 是分级机制的粘合剂**：前后端返回完全一致的 JSON，
切换只改注册表一个字段。这是允许「先前端后迁移」的前提。

---

## 12. probes 的三级数据来源

节点数量大（§9.2），手写探针不现实。按此顺序取：

| 来源 | 覆盖 | 成本 |
|---|---|---|
| **会话日志抽取**：`ns-progress.md` 的检验题 + `chats/*.ipynb` | 已学章节的 L2–L3 探针，**自带 ⏳/✅ 状态** | 一次性脚本 |
| **`.tex` 的 `\textbf{}` 关键句** | 自动生成 L1「能复述吗」探针 | filter 顺手做 |
| **人工** | red 难度节点的 L4 证明探针 | 只写少数高价值节点 |

> `ns-progress.md` 里已有现成例子：
> `⏳ 检验题已出待答：DCT 的盖子分别用什么机制封死…` / `✅ DCT 盖子检验题结清：…`
> —— 这就是带状态的 L3 probe，直接可解析。

### 12.1 掌握度写回

本仓**只读** `ns-progress.md`。用户在前端改掌握度后：

1. 生成一段符合该文件日志格式的 markdown（日期 | 话题 | 覆盖 | 检验结果）；
2. 展示给用户 review；
3. 由用户粘贴提交。

**不直接写文件** —— 该文件是 append-only 真源，且属独立子仓
（父仓红线：三子仓改动只能在各自仓内提交）。

---

## 13. 风险明细

| # | 项 | 等级 | 处置 |
|---|---|---|---|
| R1 | Python 3.14 下 flask / pypandoc-binary 是否有 wheel | **低**（原标「高」，见 §7 C3） | 无需处置。仍**不改 `.python-version`、不用系统 python** |
| R2 | `pypandoc-binary` 自带 pandoc 版本与 filter 接口是否匹配 | 中 | 退路 `brew install pandoc` + `pypandoc`；**只装一个**。本机 `pandoc` 未装（`pypandoc-binary` 自带可执行文件） |
| R3 | pandoc / KaTeX 对 `tabular`（`L{}` 列）、`\boxed{}`、`\xrightarrow` 的保真度 | **高** | 三类结构分布见 §7 的 C7。转换后**逐文件目视比对**，不可只抽查一个公式 |
| R4 | 合成的 `X#.k` 子编号漂移 | 低 | `AGENTS.md` §1.3 对策：稳定锚点显式写代号，filter 优先采信 |
| R5 | 语义边放本仓 → `.tex` 与本仓 `graph/*.yaml` 脱节 | 中 | §10.1 三条缓解：校验不静默、不降级 |
| R6 | 大节点量全图渲染性能 | 中 | §9.2 语义缩放 + 按章节切分，不默认全量 |
| R7 | `dist/` 与 `.tex` 漂移 | 中 | `provenance.json` 记 commit hash；`notebook_dirty: true` 即需重建 |

---

## 14. 未决问题（不阻塞开工）

| # | 问题 | 倾向 | 代价对比 |
|---|---|---|---|
| Q3 | 搜索是否上索引库（lunr / minisearch）？ | 起步用**朴素子串匹配** | 202 节规模下够用；上索引库是过早优化 |
| Q4 | 掌握度是否引入间隔重复（Anki 式调度）？ | **暂不** | probes 已有 `status`，调度算法是另一套复杂度；先验证探针本身有效 |
| Q5 | 是否需要 dark mode？ | 用 CSS 变量，跟随系统 | 成本低，且 graph 配色需两套 |

---

## 15. 公式渲染实现细节

`AGENTS.md` §7 给了三条硬规则，这里是落地细节（决策 D8）。

1. **pandoc 只出片段**：调 `pandoc -f latex -t html` 时**不要加 `-s`** ——
   加了就会注入指向 KaTeX CDN 的 `<script>` / `<link>`，违反禁 CDN。
2. **用构建期 Node 预渲染**：解析片段里的 `\(...\)`（行内）与 `\[...\]`（行间），
   逐个交给 `katex.renderToString(tex, { output: 'htmlAndMathml', throwOnError: false })`，
   用返回值替换原片段。实测收益：
   - 离线（无 JS 运行时依赖）；
   - 无首屏闪烁（服务端已排版）；
   - 产物自带 `<annotation encoding="application/x-tex">`，搜索索引直接提取原始 TeX。
3. **错误处理**：`throwOnError: false` 让单条公式失败时退化显示源码而**不中断整章构建**，
   但要**同时把失败项写进构建日志并计入非零退出码的警告**，否则会静默产出残缺页面。
4. **`vendored/` 仍需保留 `katex.min.css` 与字体**（只有 CSS，不需要 JS）——
   静态 HTML 里的类名要靠它上样式。
5. **若退化为客户端渲染**（不推荐）：保留 `katex.min.js`，接受首屏闪烁与 JS 依赖；
   此时 standalone HTML 更要遵守 `AGENTS.md` §3.1 三条约束。

---

## 16. 学习词条库：`json/`（阶段一 2026-09-23 建立；2026-12-05 升为内容真源）

> **定位（D31 后）**：本目录是**内容真源**，不是构建产物、也不是第二份笔记内容。
> 阶段一「只记关键词」已完成到阶段二「补全」；当前判据由 `CONTENT.md` 接管。
> 旧的「由学习会话追加关键词 → AI 补全 → 前端引用」三阶段保留为历史说明。

### 16.1 三阶段流水线

| 阶段 | 做什么 | 谁做 | 状态 |
|---|---|---|---|
| **1 记录** | 学习中出现值得展开的词条 → 往 `json/<chapter>/<code>.json` 追加 entry（只填关键词，`content: null`） | 学习会话 agent | **进行中** |
| **2 补全** | 按 `keywords` + `fill_hint` 把 `content` 写成完整文本（定理、证明、直觉、反例计算） | AI 批量处理 | 未开始 |
| **3 可视化** | 前端引用词条渲染（点开代号显示词条列表），`type: "viz"` 的 entry 挂 `viz.module` 接渲染器 | `src/` + `learning-viz` | 未开始 |

**阶段一只许记关键词，不许写 `content`** —— 关键词是「告诉后续 agent 该补什么」的指令，
现在写满反而把半成品当成品。

### 16.2 目录与文件约定

```
json/
  <chapter>/            # 章节代号作目录名，与 notebook 对应：A1、B1、C6、H4…
    <code>.json         # 一个 \subsubsection（小目）一个文件，如 A1.3.json
```

- 章节信息**历史源** = `../notebook/*.tex`（A–R 16 篇 + `partN` + `de1–4` + `lie1–3`）；2026-12-05 起内容真源是 web，见 D31，本行仅考古用。
- **代号只到两级**（`AGENTS.md` §1.3）：`A1.3.json` 合法，`A1.3.2.json` 非法。
- 一个文件 = 笔记里一个小目的全部词条；词条用 `id` 区分（见 16.3）。

### 16.3 词条（entry）schema v1

```json
{
  "id": "A1.3:mct.intuition",      // "<code>:<subject>.<slot>"，文件内唯一
  "type": "intuition",             // 见下表枚举
  "subject": "mct",                // 同文件内的分组键（mct/fatou/dct/general…）
  "title": "人读的一句话标题",
  "seed": "可选：用户原话/会话摘录，保真记录直觉来源",
  "keywords": ["关键词/短语/公式骨架，逗号列表"],   // 阶段一的核心产出
  "tex_ref": { "file": "A_analysis.tex", "line": 48 },  // 可选：指向 .tex 真源行
  "viz": { "module": "convergence-thm", "version": 1 }, // 可选：阶段三挂演示
  "fill_hint": "给阶段二 AI 的补全指令：补什么、参照什么、注意什么",
  "links": ["A1.4", "C6.3"],       // 可选：跨词条引用（两级代号）
  "content": null,                 // 阶段一恒为 null；阶段二填完整文本
  "status": "seed"                 // seed(阶段一) → drafted(阶段二) → reviewed → published(阶段三)
}
```

`type` 枚举（前端按此决定渲染样式，**不自由发挥**）：

| type | 含义 | 例子 |
|---|---|---|
| `statement` | 定理/定义的精确陈述 | MCT 条件与结论 |
| `proof` | 证明骨架 | Fatou 的 g_n = inf 构造 |
| `intuition` | 直觉/物理图像 | 「沿 n 的变化方向固定非负」 |
| `extension` | 拓展：假设放宽/加强会怎样 | MCT 递减怎么办 |
| `counterexample` | 反例 | 尖峰挤零测点、滑动质量 |
| `comparison` | 多概念对照 | 三定理条件/结论对比表 |
| `application` | 下游应用 | H4 MC 积分依赖 DCT |
| `viz` | 演示槽位（阶段三用） | convergence-thm 模块挂点 |

### 16.4 硬规则

1. **JSON 必须机器可读**：每次改动后 `uv run python -m json.tool <file>` 能过（在父仓目录跑，§6 校正 C5）。不追求人的可读性，但追求 schema 一致性。
2. **阶段一只追加不删改**：`keywords`/`seed`/`fill_hint` 可以补充，已写的不重写 —— 与 `.ipynb` 追加原则同源。
3. **`content` 在阶段二之前恒为 `null`**，`status` 恒为 `"seed"`。阶段二才改 `drafted`。
4. **公式写法**：`keywords` 里公式用 ASCII/Unicode 骨架（`∫ f_n dμ`、`f_n ↑ f`），**不写裸 LaTeX**（父仓 `AGENTS.md` 第五节）；需要精确公式时用 `tex_ref` 指回 `.tex`，不抄第二遍。
5. **不重述笔记内容**：`.tex` 已有的陈述（如三大定理的 tabular）只记 `tex_ref` 行号，`keywords` 记「转写时要补什么」，**不复制原文** —— 第二份等效数据是漂移的起点（§0 真源约定）。
6. **`seed` 字段保真**：用户口头给出的直觉（哪怕不严格）原样记进 `seed`，阶段二再精修。这是本库最值钱的字段 —— 它记录的是「学的人当时怎么想的」。
7. **`links` 只用两级代号**；指向的文件可以尚不存在（阶段二/三再建）。

### 16.5 首份样例

`json/A1/A1.3.json`（三大收敛定理，39 个词条），是 schema 的活文档 ——
新文件照它的结构写。其中 `general.viz` 词条已预留 `convergence-thm` 模块挂点
（契约样例见 §4.3，分级结论见 §11.1），阶段三直接对接。

### 16.6 反例要挂在**限定词**上，不只挂教科书经典反例

用户 2026-09-23 明确要求：「反例不仅要有教科书的经典反例，还可以关联到定理的每个细节」。

这是本库的**产品取向**（与 §8.3「反例是一等公民」同源）：一个定理的价值不在陈述，
而在**每条限定词为什么不能更强或更弱**。所以每个核心定理除常规词条外，**必须**有一条
`type: "comparison"`、`id` 以 `.quantifiers` 结尾的**限定词拆解**词条，把陈述拆成
n 个限定词，每个限定词配「去掉后的具体反例 + 结论如何失效 + 能否放宽」。

**硬要求**：每行必须给**具体函数**（`f_n = −1_[n,∞)`），禁止写「存在反例」了事。

`A1.3` 的两条样例：`mct.quantifiers`（5 个限定词）、`dct.quantifiers`（6 个限定词）。
它们各自指向的定点反例词条：

| 限定词 | 反例词条 | 构造 |
|---|---|---|
| MCT 的 `f_n >= 0` | `mct.nonneg` | `f_n = −1_[n,∞)`：单调升 ↑ 0 但 `∫f_n = −∞` |
| MCT 的 `<=`（非 `<`） | `mct.strict-incr` | 常数序列 `f_n ≡ 1_[0,1]` 被严格版排除；证明只用 `<=`；**不能靠严格化补救**（加项改极限、减项破非负） |
| MCT 的可测性 | `mct.measurable` | `1_V`（Vitali 集）不可积；但 `sup f_n` 的可测性是**推论**（可数并封闭） |
| DCT 的 `a.e.` | `dct.why-ae` | 逐点太强、依测度更弱仍成立；例外集可依赖 n 靠**可数次可加**兜住 |
| DCT 的 `<= g` 对**所有 n** | `dct.unif-in-n` | 量词顺序 `∀n ∃g_n` vs `∃g ∀n`；bump/slide 各是前者的实例 |
| DCT 的 `|f_n| <= g`（绝对值） | `dct.abs-value` | `f_n = −n·1_(0,1/n)`：`f_n <= g` 成立但 `|f_n| <= g` 不成立，`∫f_n = −1 ↛ 0` |
| DCT 的 `g ∈ L^1` | `dct.g-integrable` | 三种松法：`g ≡ ∞` / `g` 有界但 `μ(X) = ∞` / `1/x` 与 `1/√x` 差一个幂次 |

> **写词条的顺序建议**：先写 `.quantifiers` 拆解（它决定还需要哪些反例），
> 再逐条建定点反例词条，最后写 `intuition` / `proof`。反过来做容易漏掉限定词。

### 16.7 数值核验：反例里的数字必须算过

`keywords` 里出现的**任何数值**（`∫f_n` 的值、`‖f_n − f‖_1`、发散率）都必须先核验再写，
不许估。核验方式：父仓 `uv run python` + numpy 梯形积分，或解析算。

已核验并写进 `A1.3` 的数据（阶段二补全时直接引用，不要重算）：

| 序列 | `∫f_n` | `‖f_n − f‖_1` | `∫sup_{n<=N}` |
|---|---|---|---|
| `n·1_(0,1/n)`（bump） | `≡ 1` | `≡ 1` | `1 + ln N`（N=4,8,16,64 → 2.3863, 3.0794, 3.7726, 5.1589） |
| `1_[n,n+1)`（slide） | `≡ 1` | `≡ 1` | `N`（线性） |
| `(1+x/n)^n·e^(−2x)`（exp） | n=1,2,5,10,50,200 → 0.75, 0.8125, 0.8866, 0.9294, 0.9817, 0.9951 → `1` | 0.25, 0.1875, 0.1134, 0.0706, 0.0183, 0.0049 → `0` | `1`（收敛，盖子 `g = e^(−x)`） |
| `−n·1_(0,1/n)`，`g = 1_[0,1]` | `≡ −1` | — | `f_n <= g` 处处成立、`|f_n| <= g` 不成立 |
| `(1/x)·1_(1/(n+1),1/n)`（UI 无盖子） | `ln(1+1/n) → 0` | — | `sup_n f_n = 1/x`，`∫ = ∞`；`sup_n ∫_{f_n>M} = ln(1+1/M) → 0` ⟹ **UI 成立** |

> **教训（两条，都发生在本库建立当天）**：
> 1. bump/slide 的 `‖f_n − f‖_1` 是 `1` 不是 `2`（因 `f ≡ 0`）。
> 2. 初稿举的「UI 但无可积盖子」例子 `f_n = n·1_(0,1/n^2)` 是**错的** ——
>    实测 `∫sup_n f_n = 1.6445 ≈ π^2/6` 有限，它其实**有**可积盖子。
>    正确例子是上表的 `1/x` 切片版。同类地，「单调升列可严格化」的说法也错：
>    加严格升项会改变极限、减则破坏非负，`<=` 无法化归为 `<`。
>
> **规矩**：反例的每一个断言（尤其是「存在/不存在某物」这类否定断言）都要**先算后写**。
> 举反例最容易犯的错不是算错数字，而是**举了一个不满足前提的例子**。
> 父仓硬规则「正确性第一」在词条库同样适用 —— 口头报数前算一遍。

---

## 17. 导读层（guide-card/v1，2026-11-20 建立）

### 17.1 问题

单元页从「标题」直接跳到「考法/真题」，第一次读的人拿不到三样东西：

1. 这块知识为什么存在（没有它时哪一步做不下去）；
2. 整块的一条统一原则（不是逐条定义的复述）；
3. 它往后接到哪（下一章的真实代号）。

这三样在 `build/talk/` 的口述稿里有，但口述稿是给耳朵的：公式被转成口语、
矩阵与坑占了主体。直接把 talk 搬进页面，屏幕读者要读的是一篇没有公式的朗读稿。

### 17.2 三条路线与取舍

| 方案 | 好处 | 代价 | 结论 |
|---|---|---|---|
| **注入单元 json**（写进 `entries` 顶部） | 一次加载就有，不用新路径 | 破坏 doc-card/v1 契约；importer 的「拼回无损」会失败；导语与正文混在一份数据里，审计无法分开 | 否 |
| **外链 talk**（页头放「听讲解」） | 零新数据 | 读者要在两个页面之间跳；talk 没有公式，屏幕读不了；独立朗读页已于 2026-12-13 移除，只剩 `build/talk/` 的口述源 | 否 |
| **侧车 `guide/<site>/`（已选）** | 不动 doc-card；导语可单独审、单独删；六站复用同一套加载与渲染 | 多一层路径；两份数据要对齐 → 用 sha 漂移与闸门兜住 | 是 |

### 17.3 契约

`schema: "guide-card/v1"`，字段与字数区间见 `build/guide/prompt/guide-card.md`。
关键约束：

- `lead` 是判断句，≤60 字；`why` 2–4 条，每条 80–180 字；`connect` 60–160 字且代号必须存在；
- `source.unit` 永远指向**知识单元 json**（`json/...`、`cs408/json/...` 等），`unitSha` 是它的 sha256 前 12 位；
- Mode S 另有 `source.note` + `noteSha` 指向 notebook 内容源（`.tex` / `OUTLINE.md`）——
  **D31 后这两个字段是历史溯源，可选**；新 guide 只要求 `unit` + `unitSha`；
- Mode T 另有 `source.talk` + `talkSha` 指向口述稿；`__site` 没有单元 json，`unit` 沿用 `notebook/projects/README.md`；
- `generated.reviewed` 必须为 `true` 才算 done；
- 公式只允许 KaTeX `$...$`，禁止 Unicode 上标与裸 `_`。

### 17.4 渲染位置

- entry-card（数学/408 词条）：页头卡之后、第一张词条卡之前；
- doc-card（工程线/数一/408 考点）：`renderDocHtml` 的页头之后、entries 之前；
- 站点级（`scope: "site"`）：只在 `docView('graph')` 的页头之后挂一次，文件是 `<guideRoot>__site.json`；
- **默认展开、不进 tab、不加交互**：导语是「读之前先知道为什么」，折叠起来就失效了。

### 17.5 为什么不搬矩阵与坑

talk 的主体是「分类 × 功能」的矩阵与「哪几格不一样」；单元正文的考法/易错已经承担了
这部分。导语再抄一遍，两处会随内容更新各自漂移，读者也会在同一页读到两遍。
导语只保留 talk 的**第一段与第二段**（为什么、往后接），并把它压成判断句。

### 17.6 sha 漂移与闸门

- `tools/check-guide.mjs` 检查结构、长度、公式、禁词、代号、`why.h` 前缀、`source.unit/note/talk` 路径与 sha、覆盖；
- `--allow-incomplete` 只允许 pending，不允许不合格的 done；
- `--self-test` 用 8 个注入用例证明闸门真的会红（缺字段/错 sha/坏代号/口语残留/重复 lead/why 只有 1 条/why 标题不是为什么/source.unit 路径不符）；
- `--draft` 是施工期模式：卡片文件在就验，不看 `_progress.json` 是否已标 done；正式验收仍要求全部 done/skip；
- 已接进 `npm run check`；六站 560 个目标单元全部 done 或显式 skip。

### 17.7 风险

| 风险 | 表现 | 处置 |
|---|---|---|
| 与正文重复 | 导语说了考法里已经有的步骤 | 审稿时抽查 3 句；重复就删，不靠闸门 |
| 与 talk 冲突 | talk 的口语结论与 unit/源不一致 | 以 unit/源为准，写 `fixes` |
| 漂移 | talk 或 unit 改了，导语没改 | sha 比对；`_progress.json` 记 talkSha/unitSha |
| 规模 | 560 篇 × 350–900 字，审稿成本高 | 六站已按同一契约补齐；后续改内容仍以「回源 + 审稿清单」为准 |
