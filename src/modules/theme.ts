/**
 * 主题（2026-12-06）：四套命名 token 块 + 「跟随系统」。
 *
 * 约定：
 *   · CSS 侧由 `<html data-theme="cold|warm|paper|sepia">` 选择 token 块，
 *     没写就是 cold（见 styles.css 顶部）；本模块只负责算该写哪个值。
 *   · 首帧由各入口 HTML 的 `<head>` 内联脚本写 data-theme（避免 FOUC）。
 *     这里的 `initTheme()` 是运行期入口：重放一次首帧结果、挂上系统偏好监听。
 *   · 存储键沿用现有前缀 `learning-web:`；值缺省 = 跟随系统（不是存 'auto'），
 *     这样清掉键就等价于恢复默认，不会和数据层其它键混淆。
 *   · matchMedia 在 jsdom 验收台里不存在（tools/dom-harness.mjs 只给窄屏 mount
 *     注入过 stub），所有取用都必须过 `typeof` 守卫，否则 `npm run check` 会整片红。
 */

export type ThemeName = 'cold' | 'warm' | 'paper' | 'sepia';
export type ThemeChoice = 'auto' | ThemeName;

const KEY = 'learning-web:theme';
/** 跟随系统时的默认：暗色环境 → 冷灰，亮色环境 → 纸白。 */
const DARK_DEFAULT: ThemeName = 'cold';
const LIGHT_DEFAULT: ThemeName = 'paper';

export const THEME_OPTIONS: ReadonlyArray<{ id: ThemeChoice; label: string }> = [
  { id: 'auto', label: '跟随系统' },
  { id: 'cold', label: '冷灰 · 暗' },
  { id: 'warm', label: '暖纸 · 暗' },
  { id: 'paper', label: '纸白 · 亮' },
  { id: 'sepia', label: '米黄 · 亮' },
];

const NAMES: ReadonlySet<string> = new Set(['cold', 'warm', 'paper', 'sepia']);

function isThemeName(v: string | null | undefined): v is ThemeName {
  return typeof v === 'string' && NAMES.has(v);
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

/** 只写 DOM 属性，不落盘、不通知 —— 首帧脚本与本模块共用这一个动作。 */
export function applyThemeName(name: ThemeName): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', name);
}

type Listener = (name: ThemeName) => void;
const listeners = new Set<Listener>();

/** 切换主题的副作用只有两件：刷新 canvas 配色、调滚动条颜色，都由订阅方自己做。 */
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

let inited = false;

/**
 * 运行期初始化：重放首帧结果并挂系统偏好监听（只在「跟随系统」时触发）。
 * 重复调用是幂等的 —— 六站共用同一份 app.ts，热更新会再进一次。
 */
export function initTheme(): void {
  if (inited) return;
  inited = true;
  applyThemeName(effectiveTheme());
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
