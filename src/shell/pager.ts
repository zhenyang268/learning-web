import type { UnitMeta } from '../types';
import { escapeHtml } from '../renderers/markdown';
import { displayCode, titleWithoutCode } from '../modules/codes';
import { chapterOf, domainLabel, domainOf, groupLabel, groupOf, lineOfChapter } from '../modules/taxonomy';

/**
 * 正文页底「上一单元 / 下一单元」与页头位置线索。
 *
 * 为什么需要：三栏布局里导航只有**左侧目录**一条路。读者在正文底部读完之后，
 * 要么把鼠标移回左栏（长章里目录已滚走），要么按浏览器后退 —— 前者打断阅读，
 * 后者退出网站。页底分页是文档站的通行解法，且对 `file://` 单文件快照同样有效
 * （按钮走 `data-goto` 的既有委托，不新增路由）。
 *
 * 顺序**不在这里算**：由 `sidebar.ts` 的 `readingOrder` 给出（与左侧目录逐条同口径），
 * 本文件只负责渲染。这样「目录里谁挨着谁」与「翻页翻到哪」不会出现两套答案。
 */

export interface PagerModel {
  /** 已按阅读顺序排好的全量单元（`readingOrder` 的输出） */
  order: readonly UnitMeta[];
  current: string;
}

/** 上一/下一项的渲染数据 */
export interface PagerNeighbor {
  code: string;
  /** 去掉自带代号前缀后的标题（408/数一章单元的数据里标题常以章码开头） */
  title: string;
  chapter: string;
  /** 该章第一个单元的标题（章本身没有 title 字段） */
  chapterTitle: string;
  /** 本单元在该章里的序号（1-based） */
  indexInChapter: number;
  chapterCount: number;
}

function chapterInfo(order: readonly UnitMeta[], code: string): { title: string; count: number; index: number } {
  const chap = chapterOf(code);
  const list = order.filter((u) => chapterOf(u.code) === chap);
  const at = list.findIndex((u) => u.code === code);
  return {
    title: list[0]?.title ?? chap,
    count: list.length,
    index: at < 0 ? 0 : at + 1,
  };
}

function neighborOf(order: readonly UnitMeta[], code: string): PagerNeighbor | null {
  const u = order.find((x) => x.code === code);
  if (!u) return null;
  const info = chapterInfo(order, code);
  return {
    code: u.code,
    title: titleWithoutCode(u.title, u.code),
    chapter: chapterOf(u.code),
    chapterTitle: info.title,
    indexInChapter: info.index,
    chapterCount: info.count,
  };
}

function itemHtml(n: PagerNeighbor, dir: 'prev' | 'next'): string {
  const arrow = dir === 'prev' ? '← 上一单元' : '下一单元 →';
  const crumb = `${escapeHtml(n.chapter)} · 本章 ${n.indexInChapter}/${n.chapterCount}`;
  return `<button type="button" class="pager-item ${dir}" data-goto="${escapeHtml(n.code)}" title="${escapeHtml(
    `${displayCode(n.code)} ${n.title}`,
  )}">
      <span class="pager-dir">${arrow}<span class="pager-crumb">${crumb}</span></span>
      <span class="pager-line"><span class="pager-code mono">${escapeHtml(
        displayCode(n.code),
      )}</span><span class="pager-title">${escapeHtml(n.title)}</span></span>
    </button>`;
}

/**
 * 页底分页：两端各一格，缺哪端就留空位（`visibility:hidden`）——
 * 布局不跳动，读者也不必在第一章看到一颗「上一单元」的死按钮。
 */
export function renderPager(host: HTMLElement, model: PagerModel): void {
  const { order, current } = model;
  const at = order.findIndex((u) => u.code === current);
  if (at < 0) {
    host.innerHTML = '';
    return;
  }
  const prev = at > 0 ? neighborOf(order, order[at - 1].code) : null;
  const next = at < order.length - 1 ? neighborOf(order, order[at + 1].code) : null;
  if (!prev && !next) {
    host.innerHTML = '';
    return;
  }
  host.innerHTML = `<nav class="pager" aria-label="上一单元 / 下一单元">
      ${prev ? itemHtml(prev, 'prev') : '<span class="pager-item empty" aria-hidden="true"></span>'}
      ${next ? itemHtml(next, 'next') : '<span class="pager-item empty" aria-hidden="true"></span>'}
    </nav>`;
}

/**
 * 页头位置线索：`组 › 线（或域） › 章`。
 *
 * 为什么不用完整的「组 › 线 › 章 › 单元」：页头 h1 紧接着就是 `代号 + 标题`，
 * 末级已经有位置了；再重复一遍只是加长首屏。这里补的是 h1 **给不出**的两级归属 ——
 * 读者看到 `AN01.1` 时不知道它在「基础 / 度量与积分」里。
 *
 * 章码可点：回到本章第一个单元（章首页），这是从任意一节回到章首的唯一入口
 * （左侧目录要展开两层才点到）。
 */
export function breadcrumbHtml(code: string, chapterTitle: string, firstUnit: string | null): string {
  if (!code) return '';
  const chap = chapterOf(code);
  const dom = domainOf(chap);
  const line = lineOfChapter(chap);
  const parts: string[] = [];
  if (dom) parts.push(`<span class="crumb-group">${escapeHtml(groupLabel(groupOf(dom)))}</span>`);
  const mid = line ? line.label : dom ? domainLabel(dom) : '';
  if (mid) parts.push(`<span class="crumb-sec">${escapeHtml(mid)}</span>`);
  /**
   * 最后一级：**章首页给章码，其余页给章标题**。
   *
   * 章标题取自该章第一个单元的标题，所以在章首页（`X.0` / `X.1`）上它与 h1 完全同名，
   * 面包屑会变成「数据结构 › 绪论」紧接「DS01.0 绪论」——同一行字下面再说一遍。
   * 章首页改印章码（h1 里只有 `DS01.0`，这一级补的是「本章」的身份），
   * 其余页印章标题并链回章首（那是从章中间回章首的唯一入口）。
   */
  const atChapterStart = !firstUnit || firstUnit === code;
  const chapLabel = atChapterStart ? chap : titleWithoutCode(chapterTitle, chap) || chap;
  parts.push(
    atChapterStart
      ? `<span class="crumb-chap on">${escapeHtml(chapLabel)}</span>`
      : `<button type="button" class="crumb-chap" data-goto="${escapeHtml(
          firstUnit as string,
        )}" title="${escapeHtml(`回到 ${chap} 章首`)}">${escapeHtml(chapLabel)}</button>`,
  );
  return `<nav class="crumbs" aria-label="当前位置">${parts.join('<i aria-hidden="true">›</i>')}</nav>`;
}
