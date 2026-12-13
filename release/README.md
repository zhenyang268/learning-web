# release/ —— 可直接下载的单文件快照

> 这一目录**入库**（`dist/` 仍然不进 git）：做的事就是「在 GitHub 上点一下文件，
> 下载下来双击打开」。不需要服务器、不需要联网、不需要 `npm install`。

| 文件 | 内容 | 单元 |
|---|---|---|
| `knowledge-index.html` | 索引页，六份快照的入口 | — |
| `knowledge.html` | 数学系（测度 / 复分析 / 代数拓扑 / 概率 / 物理） | 199 |
| `knowledge-emath.html` | 工程数学（数值库 NL + 数值方法 + 图形学 + 微分方程） | 225 |
| `knowledge-cs408.html` | 408 考研（章讲义 + 考点 + 真题 + 拔高） | 160 |
| `knowledge-math1.html` | 数一考研（章讲义 + 考点 + 拔高） | 106 |
| `knowledge-projects.html` | 工程线（OUTLINE + NOTES） | 504 |
| `knowledge-english1.html` | 英语一（考纲 + 题型讲义 + 词表） | 40 |

## 怎么用

1. 在 GitHub 上点开要看的那个 html → 右上 **Download raw file**；
2. 双击打开。数据、字体、公式引擎全部内联在文件里，`file://` 直接跑。

要求浏览器支持 `DecompressionStream`（Chrome 80+ / Safari 16.4+ / Firefox 113+）。
低于这个版本会显示一条明确提示，不会白屏。

## 与 `dist/` 的区别

- `dist/` 是完整构建产物（约 27 MB）：四个入口页 + 四个数据根 + assets，**必须走 HTTP**，
  用于本地开发与部署。**不入 git**。
- `release/` 只放六站快照与索引页，是**发给人看**的那一份。

## 什么时候重新生成

内容改了以后：

```bash
npm run release     # = npm run build + 把五份快照同步进 release/
```

生成后把 `release/` 的改动一起提交，GitHub 上的下载物才会更新。

## 版本

- 生成日期：2026-11-21
- 六站快照：math 199 / emath 225 / cs408 160 / 数一 106 / 工程线 458 / 英一 40 单元
- 导读侧车：560 个目标单元全部 done（cs408 112、数一 72、英一 6、工程线 43、数学系 199、工程数学 128）
- 源内容仓：`notebook` @ `529acb5`

## 内容状态

- `codedesign/` 七章已从骨架扩成正文：46 个单元，`NOTES` 每章 5–8 节；
- 导读层六站全部 done，`npm run check` 已包含 `check:guide`；
- 本快照是内容完整版；发布判据见 `build/guide/prompt/check-release.md`。
