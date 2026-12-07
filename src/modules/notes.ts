/**
 * 本机笔记（2026-12-07）：右栏「我的笔记」的存储层。
 *
 * 设计约束：
 *   · 只存浏览器本机（localStorage），不上传、不参与构建 —— 这是**私人批注**，
 *     不是内容真源；内容要沉淀进正文，仍然改 `json/`。
 *   · 键按单元代号存，一个单元一段纯文本；空文本就删键，避免存一堆空串。
 *   · 隐私模式 / `file://` 下 localStorage 可能抛异常：读写都包 try，失败时退化为
 *     「本次会话不保存」，不能影响正文渲染。
 *   · 键前缀沿用 `learning-web:`，与 state / theme 同一命名空间。
 */

const KEY = 'learning-web:notes:v1';

type Store = Record<string, string>;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readAll(): Store {
  const raw = storage()?.getItem(KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Store = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function noteOf(code: string): string {
  return readAll()[code] ?? '';
}

/** 写入或删除（空文本即删除）。返回是否落盘成功。 */
export function saveNote(code: string, text: string): boolean {
  const store = storage();
  if (!store) return false;
  const all = readAll();
  if (text.trim()) all[code] = text;
  else delete all[code];
  try {
    store.setItem(KEY, JSON.stringify(all));
    return true;
  } catch {
    // 配额满 / 隐私模式：静默失败，UI 提示「未保存」
    return false;
  }
}

/** 有笔记的单元数（给右栏标题做计数，也方便将来做导出） */
export function noteCount(): number {
  return Object.keys(readAll()).length;
}
