/**
 * 主题与正文字体（2026-12-06 建，2026-12-07 扩到 14 套）。
 *
 * 约定：
 *   · CSS 侧由 `<html data-theme="…">` 选择 token 块，没写就是 cold（见 styles.css 顶部）；
 *     字体由 `<html data-font="sans|serif">` 选择，没写就是黑体。
 *   · 首帧由各入口 HTML 的 `<head>` 内联脚本写 data-theme（避免 FOUC）。
 *     字体不必进首帧脚本：页面骨架由 JS 渲染，`initTheme()` 在首次渲染前就写好了。
 *   · 存储键沿用现有前缀 `learning-web:`；值缺省 = 跟随系统（不是存 'auto'），
 *     这样清掉键就等价于恢复默认，不会和数据层其它键混淆。
 *   · matchMedia 在 jsdom 验收台里不存在（tools/dom-harness.mjs 只给窄屏 mount
 *     注入过 stub），所有取用都必须过 `typeof` 守卫，否则 `npm run check` 会整片红。
 */

export type ThemeName =
  | 'cold'
  | 'warm'
  | 'paper'
  | 'sepia'
  | 'hc'
  | 'hclight'
  | 'onedark'
  | 'dracula'
  | 'nord'
  | 'tokyo'
  | 'catppuccin'
  | 'soldark'
  | 'ghdark'
  | 'rosedawn';
export type ThemeChoice = 'auto' | ThemeName;
export type FontName = 'sans' | 'serif';

const KEY = 'learning-web:theme';
const FONT_KEY = 'learning-web:font';
/** 跟随系统时的默认：暗色环境 → 冷灰，亮色环境 → 纸白。 */
const DARK_DEFAULT: ThemeName = 'cold';
const LIGHT_DEFAULT: ThemeName = 'paper';

/** 下拉里按「暗 / 亮」分组：14 个平铺选项太难扫。 */
export const THEME_GROUPS: ReadonlyArray<{
  label: string;
  items: ReadonlyArray<{ id: ThemeName; label: string }>;
}> = [
  {
    label: '暗色',
    items: [
      { id: 'cold', label: '冷灰 · Dark Modern' },
      { id: 'warm', label: '暖纸 · Gruvbox' },
      { id: 'hc', label: '高对比 · Dark HC' },
      { id: 'onedark', label: 'One Dark Pro' },
      { id: 'dracula', label: 'Dracula' },
      { id: 'nord', label: 'Nord' },
      { id: 'tokyo', label: 'Tokyo Night' },
      { id: 'catppuccin', label: 'Catppuccin Mocha' },
      { id: 'soldark', label: 'Solarized Dark' },
      { id: 'ghdark', label: 'GitHub Dark' },
    ],
  },
  {
    label: '亮色',
    items: [
      { id: 'paper', label: '纸白 · Light Modern' },
      { id: 'sepia', label: '米黄 · Solarized Light' },
      { id: 'hclight', label: '高对比 · Light HC' },
      { id: 'rosedawn', label: 'Rosé Pine Dawn' },
    ],
  },
];

export const THEME_OPTIONS: ReadonlyArray<{ id: ThemeChoice; label: string }> = [
  { id: 'auto', label: '跟随系统' },
  ...THEME_GROUPS.flatMap((g) => g.items),
];

export const FONT_OPTIONS: ReadonlyArray<{ id: FontName; label: string }> = [
  { id: 'sans', label: '黑体' },
  { id: 'serif', label: '宋体' },
];

const NAMES: ReadonlySet<string> = new Set(THEME_OPTIONS.map((o) => o.id));

function isThemeName(v: string | null | undefined): v is ThemeName {
  return typeof v === 'string' && v !== 'auto' && NAMES.has(v);
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // 隐私模式 / 某些 file:// 宿主会直接抛，别让主题把整站带崩
    return null;
  }
}

function prefersLight(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-color-scheme: light)').matches;
  } catch {
    return false;
  }
}

/** 用户显式选过什么；没选过返回 'auto'。 */
export function themeChoice(): ThemeChoice {
  const raw = storage()?.getItem(KEY) ?? null;
  return isThemeName(raw) ? raw : 'auto';
}

/** 当前实际生效的配色名（把 'auto' 解析成具体一块）。 */
export function effectiveTheme(choice: ThemeChoice = themeChoice()): ThemeName {
  if (choice !== 'auto') return choice;
  return prefersLight() ? LIGHT_DEFAULT : DARK_DEFAULT;
}

export function fontChoice(): FontName {
  const raw = storage()?.getItem(FONT_KEY) ?? null;
  return raw === 'serif' ? 'serif' : 'sans';
}

/** 只写 DOM 属性，不落盘、不通知 —— 首帧脚本与本模块共用这一个动作。 */
export function applyThemeName(name: ThemeName): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', name);
}

function applyFontName(name: FontName): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-font', name);
}

type Listener = (name: ThemeName) => void;
const listeners = new Set<Listener>();

/** 切换主题的副作用只有一件：刷新 canvas 配色，由订阅方自己重绘。 */
export function onThemeChange(fn: Listener): void {
  listeners.add(fn);
}

export function setTheme(choice: ThemeChoice): ThemeName {
  const store = storage();
  if (choice === 'auto') store?.removeItem(KEY);
  else store?.setItem(KEY, choice);
  const name = effectiveTheme(choice);
  applyThemeName(name);
  listeners.forEach((fn) => fn(name));
  return name;
}

/** 字体切换不涉及 canvas 配色，因此不走 onThemeChange，只写属性 + 落盘。 */
export function setFont(name: FontName): FontName {
  storage()?.setItem(FONT_KEY, name);
  applyFontName(name);
  return name;
}

let inited = false;

/**
 * 运行期初始化：重放首帧结果并挂系统偏好监听（只在「跟随系统」时触发）。
 * 重复调用是幂等的 —— 六站共用同一份 app.ts，热更新会再进一次。
 */
export function initTheme(): void {
  if (inited) return;
  inited = true;
  applyThemeName(effectiveTheme());
  applyFontName(fontChoice());
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  try {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onSys = (): void => {
      if (themeChoice() !== 'auto') return;
      const name = effectiveTheme('auto');
      applyThemeName(name);
      listeners.forEach((fn) => fn(name));
    };
    // Safari < 14 只有 addListener；现代浏览器两者都有，优先 addEventListener
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onSys);
    else if (typeof mq.addListener === 'function') mq.addListener(onSys);
  } catch {
    /* 宿主不支持媒体查询：保持默认块，不影响渲染 */
  }
}
