# migration-notebook.md — notebook 退场清单

> **定于 2026-12-05**，对应 `DESIGN.md` D31。
> **目标**：`learning-web` 的六个数据根 + `guide/` 是内容真源；`../notebook/` 只留
> `LEARNING.md`（方法层长版）、`README.md`（指向 web 的指针）与历史 `.tex` 归档。
> **判据**：删掉 `notebook/` 后，`npm run check` 与 `npm run build` 仍全绿，
> 页面不出现坏链接/「源不存在」。
>
> **当前状态：依赖已拆完（2026-12-07）**。内容可直接在 web 改（`CONTENT.md`）；
> notebook 不在的机器上 `npm run check` / `npm run build` 均可跑通（`check-guide` 与
> `verify_docs` 都加了 `--no-notebook` 旁路，见下节收尾记录）。

## 0. 2026-12-07 收尾记录

- `tools/check-guide.mjs`：notebook 不可用（或 `--no-notebook`）时跳过「历史源存在性 / sha」，结构判据不放松。
- `build/verify_docs.py`：`src` / `notebook_commit` 改为可选历史字段；`--legacy-source` 才强制 notebook 形态。
- `build/reading/*.py`：去掉 `/Users/apple/...` 绝对路径，改仓库相对；入口加 `require_notebook()` 给出人话。
- 父仓 `README.md`、`docs/INDEX.md` 与本文 `DESIGN.md` §16.2：口径改为「notebook = 历史源」。
- **仍未归档**：`build/guide/make_map.py`、`build/reading/gen_*.py` 两条生成线（不在 check/build 链，保留用于从历史源重建）。
- **2026-12-13 朗读版移除**：`readable/`、`reading.html`、`release/reading.html`、`src/reading/`、
  `tools/check-reading.mjs`、`tools/build-reading-standalone.mjs` 与 `build/reading/` 生成线全部删除；
  口述稿移到 `build/talk/`，只作 guide 的脚手架。上文与 §1 里的 `build/reading/*` 均成历史记录。

---

## 1. 2026-12-05 原始清单（历史记录）

| # | 位置 | 依赖形态 | 退场动作 | 阻塞 |
|---|---|---|---|---|
| 1 | `build/verify_docs.py` `check_source` / `check_project_notes_lossless` | 校验 `src.file` 存在、sha256 一致、按源重切分对账 | 加 `--no-source` 开关；notebook 不在时跳过这两类，只保留结构/覆盖；长期把「源一致性」改为 web 内部的 `content_rev` | 无（可先做开关） |
| 2 | `build/verify_kb.py` | `tex_ref` 区间校验（已因 `slices.json` 缺失跳过） | 删除区间校验分支；`tex_ref` 只作历史字段 | 无 |
| 3 | `tools/write-provenance.mjs` | 读 `../notebook` 的 git commit/dirty | 改为读**本仓** `git rev-parse`，写 `content_commit` / `content_dirty`；`notebook_commit` 仅保留旧字段 | 无 |
| 4 | `tools/check-graph.mjs` + `src/modules/graph-model.ts` | 要求 `graph/*.yaml` 有 `notebook_commit` | 改为要求 `content_commit`（旧字段兼容）；一次性给全部 yaml 补 `content_commit` | 无 |
| 5 | `tools/check-guide.mjs` | Mode S 要求 `source.note` + `noteSha` 且路径在 notebook | Mode S 改为只校验 `source.unit` + `unitSha`；`note/noteSha` 变可选历史字段 | 无 |
| 6 | `build/guide/make_map.py` / `migrate_source.py` | 从 notebook 源反查 talk/note | 归档；新 guide 直接按 `code` 写 | 无 |
| 7 | `src/renderers/card.ts` / `shell/aside.ts` / `app.ts` | 显示 `src.file`、`tex_ref`、`notebook_commit` | 保留显示但改成「历史源：已归档」；不再尝试解析路径 | 无 |
| 8 | `src/content/content-map.json` `fixups[]` | 记录旧 notebook 路径 | 保留为历史；新增 fixup 不再引用 notebook | 无 |
| 9 | `build/reading/gen_408.py` / `gen_writing.py` | 读 notebook 的 talk/words | 改为读 `build/reading/talk/`（已在 web）或归档 | 需确认 |
| 10 | `docs/content-map.md` / `AGENTS.md` / `DESIGN.md` | 文字引用 notebook 为源 | 已改为「历史源」；后续清理残留引用 | 无 |
| 11 | `../notebook/README.md` | 自称内容仓 | 改成指针：内容真源 → `learning-web`；本仓只留 `LEARNING.md` 与历史 `.tex` | 无 |
| 12 | 父仓 `README.md` / `docs/INDEX.md` / `docs/context/agent-context.md` | 把 notebook 列为笔记与学习内容仓 | 改为「历史笔记仓，内容已迁 web」 | 需跨仓提交 |

---

## 2. 建议顺序

1. **先拆闸门**（#1–#6）：让「notebook 不存在」时 `npm run check` 仍能跑。
   - 给 `verify_docs.py` 加 `--no-source`，自动检测 `../notebook` 不存在时降级。
   - `write-provenance.mjs` 改本仓 commit；`check-graph` 接受 `content_commit`。
   - `check-guide` 的 `note/noteSha` 改为可选；已有 guide 的 `note` 字段保留不删。
2. **再拆渲染**（#7）：`⌾ 溯源` 显示「历史源已归档」，不构造坏路径。
3. **最后改指针**（#11–#12）：notebook README 与父仓文档改口径；`LEARNING.md` 是否迁到 web 单独裁决。
4. **归档而非删除**：`notebook/` 的 `.tex` 先 `git mv` 到 `notebook/archive/` 或保留只读；
   **删除仓库是最后一步，需用户明确确认**（`git clean` 禁 `-x`，见父仓 `AGENTS.md`）。

---

## 3. 不能删的东西

- `notebook/LEARNING.md`：方法层长版，30+ 处按节号引用（父仓 docs、learning-todo、web review packets）。
  迁走要先改所有引用；当前**保留**。
- `notebook/math/` 的 `.tex`：内容虽已进 web，但 PDF 编译链、公式核对仍可能用；
  **先归档，不删**。
- `notebook/projects/*/OUTLINE.md` / `NOTES.md`：web 的 doc-card 是逐节搬运，
  但 `meta.lecture` 指针与 `verify_docs` 的无损对账仍引用；拆完 #1 后再归档。

---

## 4. 验收命令（退场后应全绿）

```bash
# 不移动目录的判据（2026-12-07 起）：两个闸门走「历史源缺席」分支
npm run verify:standalone

# 真实验收（需要用户确认；移的是独立仓）
mv ../notebook ../notebook.off
npm run check
npm run build
mv ../notebook.off ../notebook
```

- `npm run check` 不得出现「源文件不存在」「sha256 不符」「note 源不存在」。
- `npm run build` 的 `dist/provenance.json` 只含 `content_commit`，不含 notebook 路径。
- 页面 `⌾ 溯源` 不出现死链；`guide` 不因 `noteSha` 漂移报错。

---

## 5. 当前不做的事

- **不删 `notebook/`**：本清单只拆依赖，删除需用户单独确认。
- **不迁移 `LEARNING.md`**：它被跨 5 仓按节号引用，迁移是独立工程。
- **不改 `src` 渲染逻辑**：先让闸门通过，再改 UI 文案；避免内容施工与前端改动互相阻塞。
