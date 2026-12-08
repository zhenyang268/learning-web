/**
 * 展示层代号（display code）。
 *
 * 背景：单单元章在 json 里的 code 就是章码本身（如 Q8、H5、R1），没有 `.1`
 * 后缀；多单元章是 de1.1 / A1.2 这种。用户口径：**子节必须带子标号**——
 * 侧栏/正文/右栏里唯一子节应显示为 Q8.1，而不是和章标题一样叫 Q8。
 *
 * 为什么在显示层修而改数据：① 已入库 ~90 个单单元章 + 全库 links + 56 个
 * graph/*.yaml 都用裸章码互相引用，数据迁移是全库手术；② JSON agent 还在
 * 并行写 json/（GEN_BRIEF 契约就是章码引用），中途改约定必然撞车。
 *
 * 规则：code 里没有 `.` → 视为「该章唯一子节」，显示为 `<code>.1`。
 * 内部代号（hash 路由、json 路径、mastery 键、links 匹配、data-goto）
 * **一律保持原样**，只有渲染给人看的文本经过本函数。
 * 正文内容里引用的代号（gotoChip 的 label 是对原文的引用）不经过这里，
 * 避免改变文意（如「组代号 C9 非法」这类教材式表述）。
 */
export function displayCode(code: string): string {
  return code.includes('.') ? code : `${code}.1`;
}

/**
 * 去掉标题里**自带的代号前缀**。
 *
 * 现场：408 / 数一的**章单元**（`<章>.0`）标题写成了「DS01 绪论」「HS01 函数、极限、连续」，
 * 而页头 h1 的格式本来就是「代号 + 标题」，于是渲染成「DS01.0 DS01 绪论」——同一个代号
 * 在一行里出现两次（2026-11-29 实测：cs408 25 处、kaoyan 22 处，占四站章单元的大半）。
 *
 * 为什么在渲染层剥、不改数据：`cs408/json` 与 `kaoyan/json` 是 `npm run import:docs`
 * 的产物，直接改 json 会在下次导入时被源覆盖；改 notebook 源属于跨仓改动，
 * 而这条只是**展示层**的重复，不影响代号、路由、索引与搜索。
 *
 * 规则（只剥「代号 + 紧随的分隔符」，剥完不足 2 字则原样返回，绝不把标题剥没）：
 *   1. `title` 以自身 `code` 开头         → 去掉 code；
 *   2. `title` 以所属 `chapter` 开头       → 去掉 chapter（章单元的常见写法）；
 *   3. 去掉紧随的空格 / `·` / `-` / `—` / `:` / `：`。
 * 不是「包含」判断：`AN01 黎曼积分的本质` 这类**正文式**标题里即使出现代号也不动
 * （只在开头匹配，代价是漏掉极少数前置代号，收益是绝不误伤标题正文）。
 */
/**
 * 导航用的纯文本标题（2026-12-08）：侧栏/目录不跑 Markdown，`$L^p$` 与反引号
 * 会原样显示成美元符号。这里只去掉**定界符**，保留里面的表达式（L^p 仍可读）。
 * 正文标题仍走 renderInline，公式照常排版。
 */
export function plainTitle(title: string): string {
  return (title ?? '')
    .replace(/\$([^$]*)\$/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\*\*/g, '')
    .trim();
}

export function titleWithoutCode(title: string, code = ''): string {
  const raw = (title ?? '').trim();
  if (!raw || !code) return raw;
  const chap = code.split('.')[0] ?? code;
  const norm = (s: string): string => s.replace(/\s+/g, '').toLowerCase();
  for (const prefix of [code, chap]) {
    if (!prefix) continue;
    // 前缀必须按「原样大小写」出现在开头，且下一个字符不是字母/数字（DS010 ≠ DS01）
    if (!raw.startsWith(prefix)) continue;
    const rest = raw.slice(prefix.length);
    if (/^[A-Za-z0-9]/.test(rest)) continue;
    const trimmed = rest.replace(/^[\s·\-—:：]+/, '').trim();
    // 允许单字标题（「DS05 图」→「图」）：旧版要求 ≥2 字，导致这类标题原样显示成
    // 「DS05.0 DS05 图」；也不能在长前缀已经匹配后回退到短前缀（会切出「.0 图」）。
    if (trimmed.length >= 1 && trimmed.length < raw.length) return trimmed;
    if (prefix === code) break;
  }
  // 大小写不敏感的第二轮（数据里偶见 ds01 / DS01 混写）
  for (const prefix of [code, chap]) {
    if (!prefix) continue;
    if (!norm(raw).startsWith(norm(prefix))) continue;
    const rest = raw.slice(prefix.length).replace(/^[\s·\-—:：]+/, '').trim();
    if (rest.length >= 1 && rest.length < raw.length) return rest;
  }
  return raw;
}
