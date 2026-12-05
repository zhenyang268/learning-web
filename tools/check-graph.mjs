/**
 * 图谱语义边的 Node 侧确定性校验（无浏览器）。
 *
 * 校验对象：graph/*.yaml（语义边真源）+ json/ 索引（代号全集）+ src/modules/graph-model.ts（合并逻辑）。
 * 检查项：
 *   1. yaml 可解析、有 notebook_commit、nodes 非空；
 *   2. 节点代号都存在于 json/ 索引（代号消失 = 真源过期，报错不降级）；
 *   3. 边类型 ∈ {prereq, tension, dual, applies}；两端代号合法、不自指；
 *   4. **prereq 合并后全库无环**（Kahn 拓扑成功；有环 → 列出环上节点，非零退出）；
 *   5. normalizeSemYaml 零 problems（与 mergeGraph 同一份代码，浏览器里跑什么这里就验什么）。
 *
 * 用法：NODE_PATH=<托管 node workspace>/node_modules node tools/check-graph.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// 数据根在 main 处按 --subject 从 src/subjects.ts 取（唯一真源，本文件不写第二份路径）
let JSON_DIR = process.env.HARNESS_JSON ?? path.join(ROOT, 'json');
let GRAPH_DIR = path.join(ROOT, 'graph');
let REL_PREFIX = 'json/';

let pass = 0;
let fail = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) pass += 1;
  else {
    fail += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function loadTs(entry) {
  const res = await esbuild.build({
    entryPoints: [path.join(ROOT, entry)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'es2022',
    logLevel: 'silent',
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', res.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

/**
 * json/ 索引：单元代号 + 标题 + links（与前端 UnitMeta 同构的最小实现）。
 *
 * ⚠️ 解析失败**不能静默跳过**：JSON agent 会并发写入 json/，读到写一半的文件时
 * `JSON.parse` 抛错，静默 `continue` 会让该单元「从索引里消失」，于是它被 yaml 引用时
 * 误报「节点 X 不在知识库索引里」——闸门结果随机波动（实测 D1/D2/D3 集体误报，重跑就绿）。
 * 所以：解析失败先**短重试**（等写完），仍失败才记进 unreadable 并在结尾显式警告。
 */
const unreadable = [];

function readJsonWithRetry(abs, relPath) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return JSON.parse(fs.readFileSync(abs, 'utf8'));
    } catch (err) {
      if (attempt === 2) {
        unreadable.push(`${relPath} — ${err.message.slice(0, 80)}`);
        return null;
      }
      // 同步短等待（校验脚本是同步的，用 busy-wait 100ms 等对方写完）
      const t0 = Date.now();
      while (Date.now() - t0 < 100) { /* spin */ }
    }
  }
  return null;
}

function scanUnits() {
  const units = [];
  if (!fs.existsSync(JSON_DIR)) return units;
  for (const chapter of fs.readdirSync(JSON_DIR).sort()) {
    const dir = path.join(JSON_DIR, chapter);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const name of fs.readdirSync(dir).sort()) {
      if (!name.endsWith('.json') || name === 'index.json') continue;
      const rel = `${REL_PREFIX}${chapter}/${name}`;
      const d = readJsonWithRetry(path.join(dir, name), rel);
      if (!d) continue;
      if (typeof d.code !== 'string') {
        unreadable.push(`${rel} — 缺 code 字段`);
        continue;
      }
      const links = new Set();
      for (const e of d.entries ?? []) for (const l of e.links ?? []) links.add(l);
      units.push({ path: rel, code: d.code, chapter, title: d.title ?? d.code, cards: [], links: [...links] });
    }
  }
  return units;
}

function loadYamls() {
  const out = new Map();
  if (!fs.existsSync(GRAPH_DIR)) return out;
  const YAML = require('yaml');
  for (const name of fs.readdirSync(GRAPH_DIR).sort()) {
    if (!name.endsWith('.yaml')) continue;
    const letter = name.slice(0, -'.yaml'.length);
    try {
      out.set(letter, YAML.parse(fs.readFileSync(path.join(GRAPH_DIR, name), 'utf8')));
    } catch (err) {
      out.set(letter, null);
      failures.push(`graph/${name} 解析失败 — ${err.message}`);
      fail += 1;
    }
  }
  return out;
}

// 数据根从学科配置取（`--subject cs408` 直接复用同一套闸门）
const SUBJECT_ID = (() => {
  const i = process.argv.indexOf('--subject');
  return i >= 0 ? process.argv[i + 1] : 'math';
})();
const subjectsMod = await loadTs('src/subjects.ts');
// 2026-11-14：站点从 2 个扩到 4 个，别再写 `cs408 ? CS408 : MATH` 的三元
// 未知学科**直接失败**，不静默回退 math（否则 `--subject english1` 会在验数学站，
// 五站接入时这类回退最危险：闸门全绿但一片没测）。
const SUBJ = subjectsMod.SUBJECTS.find((s) => s.id === SUBJECT_ID);
if (!SUBJ) {
  console.error(
    `[check-graph] 未知学科：${SUBJECT_ID}` +
      `（可选 ${subjectsMod.SUBJECTS.map((s) => s.id).join('|')}）`,
  );
  process.exit(1);
}
REL_PREFIX = SUBJ.dataRoot;
JSON_DIR = process.env.HARNESS_JSON ?? path.join(ROOT, SUBJ.dataRoot.replace(/\/$/, ''));
GRAPH_DIR = path.join(ROOT, SUBJ.graphRoot.replace(/\/$/, ''));

const { mergeGraph, normalizeSemYaml } = await loadTs('src/modules/graph-model.ts');
const units = scanUnits();
const yamls = loadYamls();

console.log(`[check-graph] 学科 ${SUBJ.id} · 数据根 ${SUBJ.dataRoot} · 语义边根 ${SUBJ.graphRoot}`);
check(`${SUBJ.dataRoot} 索引非空`, units.length > 0, `${units.length} 单元`);

if (yamls.size === 0) {
  console.log(`${SUBJ.graphRoot} 下没有 yaml —— 跳过语义边检查（派生边自检仍然跑）。`);
}

const known = new Set(units.map((u) => u.code));

// 逐文件规范化：problems 必须为空
for (const [letter, doc] of yamls) {
  const r = normalizeSemYaml(letter, doc, known);
  check(`graph/${letter}.yaml 规范化零问题`, r.problems.length === 0, r.problems.join('；'));
  if (doc && typeof doc === 'object') {
    const commit = doc.content_commit || doc.notebook_commit;
    check(`graph/${letter}.yaml 有 content_commit（或历史 notebook_commit）`,
      typeof commit === 'string' && commit.length > 0);
    check(`graph/${letter}.yaml nodes 非空`, doc.nodes && Object.keys(doc.nodes).length > 0);
  }
}

// 合并图：prereq 必须无环
const merged = mergeGraph(units, yamls);
check('合并后 prereq 无环', merged.cycleNodes.size === 0, [...merged.cycleNodes].join(' '));
check('拓扑序覆盖全部代号', merged.order.length === merged.codes.length || merged.cycleNodes.size > 0,
  `order=${merged.order.length} codes=${merged.codes.length}`);

// yamlStatus：所有已提供文件必须 ok
for (const s of merged.yamlStatus) {
  check(`yamlStatus[${s.letter}] ok`, s.ok, s.note);
}

// 边端点全部在索引内（合并逻辑保证，双保险）
for (const e of merged.directed) {
  check(`有向边端点 ${e.from}->${e.to} 合法`, known.has(e.from) && known.has(e.to));
}
for (const e of merged.undirected) {
  check(`无向边端点 ${e.a}-${e.b} 合法`, known.has(e.a) && known.has(e.b));
}

console.log(`\n=== check-graph：PASS ${pass} · FAIL ${fail} ===`);
// 有读不了的文件 = 索引不全，后续「节点不在索引里」类断言全部失去意义 → 显式失败。
// 静默跳过会让闸门在 JSON agent 并发写入时随机波动（实测误报 D1/D2/D3 集体不在索引）。
if (unreadable.length) {
  console.log(`\n⚠ 有 ${unreadable.length} 个 json 读不出来（索引不完整，结果不可信）：`);
  for (const u of unreadable.slice(0, 20)) console.log('  ✗', u);
  if (unreadable.length > 20) console.log(`  …另 ${unreadable.length - 20} 个`);
  process.exit(1);
}
if (fail) {
  console.log('失败明细：');
  for (const f of failures.slice(0, 40)) console.log('  ✗', f);
  process.exit(1);
}
