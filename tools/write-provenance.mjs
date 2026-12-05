/**
 * 写 `dist/provenance.json` —— 构建时快照**本仓内容**的 git 状态。
 *
 * 2026-12-05（D31）起内容真源是 learning-web 自己：`content_commit` / `content_dirty`
 * 是「页面与内容是否一致」的判据。`notebook_commit` 仅作历史字段保留：
 * 若 `../notebook` 仍在，就记下它当时的 commit；不在就写 null，**不报错**。
 *
 * 用法：npm run build 的最后一步（也可单跑）
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NOTEBOOK = process.env.LEARNING_NOTEBOOK
  ? path.resolve(process.env.LEARNING_NOTEBOOK)
  : path.resolve(ROOT, '..', 'notebook');

function git(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
}

function snapshot(repo) {
  if (!fs.existsSync(path.join(repo, '.git'))) return null;
  try {
    return {
      commit: git(repo, ['rev-parse', 'HEAD']),
      dirty: git(repo, ['status', '--porcelain']).length > 0,
    };
  } catch {
    return null;
  }
}

const content = snapshot(ROOT);
if (!content) {
  // 本仓不是 git 仓（例如从 tarball 解压）：明确失败，不写「看起来有出处」的假文件
  console.error(`CRIT 找不到本仓 git 状态：${ROOT}`);
  process.exit(1);
}
const notebook = snapshot(NOTEBOOK);

const out = {
  content_repo: ROOT,
  content_commit: content.commit,
  content_dirty: content.dirty,
  // 历史字段：notebook 退场后为 null；旧消费方仍可读
  notebook_repo: notebook ? NOTEBOOK : null,
  notebook_commit: notebook ? notebook.commit : null,
  notebook_dirty: notebook ? notebook.dirty : null,
  built_at: new Date().toISOString(),
  generator: 'tools/write-provenance.mjs',
  files: [],
};

const DIST = path.join(ROOT, 'dist');
fs.mkdirSync(DIST, { recursive: true });
const dest = path.join(DIST, 'provenance.json');
fs.writeFileSync(dest, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
console.log(
  `provenance: ${path.relative(ROOT, dest)} · content ${content.commit.slice(0, 7)}` +
    `${content.dirty ? ' (dirty)' : ''}` +
    (notebook ? ` · notebook ${notebook.commit.slice(0, 7)}` : ' · notebook 已退场'),
);
