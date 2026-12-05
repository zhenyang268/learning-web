#!/usr/bin/env python
"""LEARNING 内容审计：按 CONTENT.md 检查六站单元。

只读，不修改任何文件。输出 Markdown 报告 + 可选 JSON。

用法（在 learning-web 下）：
  uv run python build/audit_learning.py                    # 六站全量
  uv run python build/audit_learning.py --site math        # 单站
  uv run python build/audit_learning.py --code AN01.1      # 单单元（可重复）
  uv run python build/audit_learning.py --strict           # CRIT 非零退出 1
  uv run python build/audit_learning.py --json out.json    # 机器读

判据分层：
  CRIT  确定不合格：JSON 坏 / 必填缺失 / Unicode 上标 / 待核验残留 /
        已核验数字重算不符 / quantifiers 表 <3 行或写「存在反例」/
        非 heading 空正文 / 标了 reviewed 却仍有 CRIT。
  WARN  需要人工判断：缺 guide / 缺 intuition / 缺 proof / 缺 application /
        缺 probe / 禁词 / 词条过短 / keywords 含裸 LaTeX / 重复标题。
  INFO  只统计不判错：未标 reviewed / 数字无法重算（文献值、带符号闭式）。
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

WEB = Path(__file__).resolve().parents[1]
SITES = {
    "math": WEB / "json",
    "emath": WEB / "emath" / "json",
    "cs408": WEB / "cs408" / "json",
    "kaoyan": WEB / "kaoyan" / "json",
    "projects": WEB / "projects" / "json",
    "english1": WEB / "english1" / "json",
}
GUIDE = WEB / "guide"

BAD_WORDS = ["显然", "易证", "类似可证", "众所周知", "不难发现", "值得注意的是", "不再赘述", "从略"]
BAD_WORDS_RE = re.compile("|".join(BAD_WORDS))
# 这些是「专治显然」「不是显然」「并不显然」等 meta 用法，不算禁词命中
META_RE = re.compile(r"(专治|不是|并不|不|别当|别把|容易被当成|容易被当成|被当成|看似)[「『]?显然")
# 真题导语里的「纯文本从略」是固定声明，不是内容偷懒
EXAM_DISCLAIMER_RE = re.compile(r"纯文本从略")
SUP_RE = re.compile(r"[²³¹⁰⁴⁵⁶⁷⁸⁹ᵀᴴᵖⁿ]")
VAGUE_CE_RE = re.compile(r"存在反例|举一个反例|反例略|略去|从略|自行构造")
MARK_RE = re.compile(r"【已核验:([^|】]+)\|([^】]+)】")
LEFTOVER_RE = re.compile(r"【待核验")
KEYWORD_LATEX_RE = re.compile(r"\\[A-Za-z]+")

SAFE = {
    "abs": abs, "min": min, "max": max, "round": round, "len": len,
    "sum": sum, "range": range, "sorted": sorted, "enumerate": enumerate,
    "zip": zip, "all": all, "any": any, "int": int, "float": float,
    "sqrt": math.sqrt, "pi": math.pi, "e": math.e, "exp": math.exp,
    "log": math.log, "log2": math.log2, "log10": math.log10,
    "sin": math.sin, "cos": math.cos, "tan": math.tan,
    "asin": math.asin, "acos": math.acos, "atan": math.atan,
    "atan2": math.atan2, "degrees": math.degrees, "radians": math.radians,
    "sinh": math.sinh, "cosh": math.cosh, "tanh": math.tanh,
    "gamma": math.gamma, "lgamma": math.lgamma, "erf": math.erf,
    "erfc": math.erfc, "factorial": math.factorial, "comb": math.comb,
    "perm": math.perm, "prod": math.prod, "inf": math.inf,
    "complex": complex, "math": math,
}


def norm_num(s: str):
    s = (s.strip().replace("−", "-").replace("–", "-")
         .replace("×", "*").replace("·", "*").replace(",", ""))
    if s.endswith("j") or "j" in s:
        return complex(s)
    return float(s)


def eval_expr(expr: str):
    e = (expr.replace("^", "**").replace("−", "-").replace("×", "*")
         .replace("·", "*").replace("π", "pi"))
    if not re.match(r"^[\w\s+\-*/%^<>=!,:.\[\]()'\"~&|]+$", e):
        raise ValueError("unsafe")
    return eval(e, {"__builtins__": {}}, dict(SAFE))  # noqa: S307


def close(a, b) -> bool:
    try:
        if isinstance(a, complex) or isinstance(b, complex):
            return abs(complex(a) - complex(b)) <= max(1e-9, abs(complex(b)) * 1e-6)
        return abs(float(a) - float(b)) <= max(1e-9, abs(float(b)) * 1e-6)
    except Exception:
        return False


class Finding:
    __slots__ = ("site", "code", "path", "severity", "rule", "detail")

    def __init__(self, site, code, path, severity, rule, detail=""):
        self.site, self.code, self.path = site, code, path
        self.severity, self.rule, self.detail = severity, rule, detail

    def as_dict(self):
        return {"site": self.site, "code": self.code, "path": self.path,
                "severity": self.severity, "rule": self.rule, "detail": self.detail}


def guide_path(site: str, code: str) -> Path:
    chapter = code.split(".")[0]
    return GUIDE / site / chapter / f"{code}.json"


def check_marks(content: str, add):
    for m in MARK_RE.finditer(content):
        val_s, expr = m.group(1), m.group(2)
        try:
            got = eval_expr(expr)
            want = norm_num(val_s)
            if not close(want, got):
                add("CRIT", "verified-number-mismatch",
                    f"标注 {val_s} ≠ 重算 {got}（{expr}）")
        except Exception:
            # 不能重算的（带符号 / 文献值）只提示，不判错
            add("INFO", "verified-number-uncheckable", f"{val_s}（{expr}）")


def check_text(content: str, add, where: str):
    if LEFTOVER_RE.search(content):
        add("CRIT", "leftover-pending-mark", where)
    if SUP_RE.search(content):
        m = SUP_RE.search(content)
        s = max(0, m.start() - 20)
        add("CRIT", "unicode-superscript", f"{where}: …{content[s:m.end()+20]}…")
    for m in BAD_WORDS_RE.finditer(content):
        s = max(0, m.start() - 16)
        snippet = content[s:m.end() + 16].replace("\n", " ")
        if META_RE.search(content[max(0, m.start() - 8):m.end() + 4]):
            continue
        if EXAM_DISCLAIMER_RE.search(snippet):
            continue
        add("WARN", "banned-word", f"{where}: …{snippet}…")
    check_marks(content, add)


def audit_entry_card(site: str, code: str, path: Path, d: dict, findings: list):
    def add(sev, rule, detail=""):
        findings.append(Finding(site, code, str(path.relative_to(WEB)), sev, rule, detail))

    for key in ("schema", "code", "chapter", "title", "entries"):
        if key not in d:
            add("CRIT", "missing-field", key)
    entries = d.get("entries")
    if not isinstance(entries, list) or not entries:
        add("CRIT", "empty-entries")
        return
    types = {e.get("type") for e in entries}
    ids = [str(e.get("id", "")) for e in entries]
    subs = {e.get("subject") for e in entries}

    gp = guide_path(site, code)
    if not gp.exists():
        add("WARN", "missing-guide", str(gp.relative_to(WEB)))

    if "intuition" not in types:
        add("WARN", "missing-intuition")
    if "proof" not in types:
        add("WARN", "missing-proof")
    if "application" not in types:
        add("WARN", "missing-application")
    if "probe" not in types:
        add("WARN", "missing-probe")

    quant = [e for e in entries if str(e.get("id", "")).endswith(".quantifiers")]
    if not quant:
        add("WARN", "missing-quantifiers")
    for e in quant:
        c = e.get("content") or ""
        rows = len(re.findall(r"^\|.*\|\s*$", c, re.M)) - 2  # 表格：去掉表头与分隔行
        # 非表格写法（**步骤①** + 「能否放宽」）同样合法：按「能否放宽」出现次数计行
        row_marks = c.count("能否放宽")
        if rows < 3 and row_marks < 3:
            add("CRIT", "quantifiers-too-few-rows",
                f"{e.get('id')}: 表格 {rows} 行 / 能否放宽 {row_marks} 处")
        for m in VAGUE_CE_RE.finditer(c):
            # 「不许写存在反例」「禁止空泛的存在反例」是元叙述，不是偷懒
            before = c[max(0, m.start() - 24):m.start()]
            if re.search(r"(不许|禁止|不要|不写|别写|不能写|切片|教材|原文)", before):
                continue
            add("CRIT", "vague-counterexample", str(e.get("id")))
            break

    seen_titles = Counter()
    for e in entries:
        eid = str(e.get("id", ""))
        c = e.get("content") or ""
        if e.get("type") != "heading" and not c.strip():
            add("CRIT", "empty-content", eid)
        # 数值库的六字段单元（NL 的 body.s01–s06）按契约就是短条目，不判短
        nl_six = re.match(r"NL\d+\.\d+:body\.s0[1-6](?:-\d+)?$", eid)
        if (len(c.strip()) < 120 and not nl_six
                and e.get("type") not in ("heading", "introduction")
                and "lec-head" not in eid):
            add("WARN", "short-content", f"{eid}: {len(c.strip())} 字")
        seen_titles[e.get("title", "")] += 1
        check_text(c, add, eid)
        for kw in e.get("keywords") or []:
            if isinstance(kw, str) and KEYWORD_LATEX_RE.search(kw):
                add("WARN", "keyword-latex", f"{eid}: {kw[:40]}")
    for title, n in seen_titles.items():
        if title and n > 1:
            add("WARN", "duplicate-title", f"{title} ×{n}")

    # 审核状态：reviewed 是覆盖指标，不按缺陷计
    for e in entries:
        gb = e.get("generated_by") or {}
        st = e.get("status")
        if st == "reviewed" and gb.get("reviewed") is not True:
            add("CRIT", "reviewed-state-inconsistent", f"{e.get('id')}: status=reviewed 但 reviewed!=true")
        if st not in ("reviewed", "published"):
            add("INFO", "unreviewed", str(e.get("id")))


def audit_doc_card(site: str, code: str, path: Path, d: dict, findings: list):
    def add(sev, rule, detail=""):
        findings.append(Finding(site, code, str(path.relative_to(WEB)), sev, rule, detail))

    for key in ("schema", "code", "chapter", "title", "entries"):
        if key not in d:
            add("CRIT", "missing-field", key)
    entries = d.get("entries")
    if not isinstance(entries, list) or not entries:
        add("CRIT", "empty-entries")
        return
    ids = [str(e.get("id", "")) for e in entries]
    if len(ids) != len(set(ids)):
        add("CRIT", "duplicate-entry-id")
    types = Counter(e.get("type") for e in entries)
    for e in entries:
        eid = str(e.get("id", ""))
        c = e.get("content") or ""
        if e.get("type") != "heading" and not c.strip():
            add("CRIT", "empty-content", eid)
        # 数值库六字段单元按契约就是短条目（survey 的 是什么/为什么/结论/判据/前置/误解）
        nl_six = re.match(r"NL\d+\.\d+:body\.s0[1-6](?:-\d+)?$", eid)
        if (len(c.strip()) < 60 and not nl_six
                and e.get("type") not in ("heading", "introduction")
                and "lec-head" not in eid):
            add("WARN", "short-content", f"{eid}: {len(c.strip())} 字")
        check_text(c, add, eid)
    # 应试单元至少要有考法或正文；工程线至少要有正文或引言。
    # 注意：不同章的小节拆分不同，不能按固定 `.s01` 判。
    kinds = {eid.split(":")[-1].split(".")[0] for eid in ids if ":" in eid}
    # 章首 `.0` 单元承载章讲义，不按考点小节判
    if not code.endswith(".0"):
        if site in ("cs408", "kaoyan"):
            if not ({"kaofa", "body", "intro"} & kinds):
                add("WARN", "no-kaofa-or-body", f"kinds={sorted(kinds)}")
        else:
            if not ({"body", "intro"} & kinds):
                add("WARN", "no-body", f"kinds={sorted(kinds)}")
    # doc-card 暂无统一 reviewed 字段，跳过审核状态


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", choices=["all", *SITES], default="all")
    ap.add_argument("--code", action="append", default=[])
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--json", default="")
    ap.add_argument("--out", default="")
    args = ap.parse_args()

    sites = list(SITES) if args.site == "all" else [args.site]
    findings: list[Finding] = []
    stats = defaultdict(Counter)

    for site in sites:
        root = SITES[site]
        if not root.exists():
            continue
        for p in sorted(root.rglob("*.json")):
            if p.name == "index.json":
                continue
            rel = str(p.relative_to(WEB))
            try:
                d = json.loads(p.read_text(encoding="utf-8"))
            except Exception as exc:
                findings.append(Finding(site, p.stem, rel, "CRIT", "json-parse", str(exc)))
                continue
            code = d.get("code") or p.stem
            if args.code and code not in args.code:
                continue
            schema = d.get("schema")
            stats[site]["units"] += 1
            stats[site][schema or "unknown"] += 1
            if schema == "entry-card/v2":
                audit_entry_card(site, code, p, d, findings)
            elif schema == "doc-card/v1":
                audit_doc_card(site, code, p, d, findings)
            else:
                findings.append(Finding(site, code, rel, "CRIT", "unknown-schema", str(schema)))

    sev = Counter(f.severity for f in findings)
    rules = Counter(f.rule for f in findings)
    by_unit = defaultdict(list)
    for f in findings:
        by_unit[(f.site, f.code)].append(f)

    lines = ["# LEARNING 内容审计", "", f"- 范围：{', '.join(sites)}",
             f"- 单元：{sum(s['units'] for s in stats.values())}",
             f"- CRIT：{sev['CRIT']} ｜ WARN：{sev['WARN']} ｜ INFO：{sev['INFO']}", ""]
    lines.append("## 汇总")
    lines.append("")
    lines.append("| 站点 | 单元 | CRIT | WARN | INFO | 规则分布 |")
    lines.append("|---|---:|---:|---:|---:|---|")
    for site in sites:
        fs = [f for f in findings if f.site == site]
        c = Counter(f.rule for f in fs)
        lines.append(f"| {site} | {stats[site]['units']} | "
                     f"{sum(1 for f in fs if f.severity == 'CRIT')} | "
                     f"{sum(1 for f in fs if f.severity == 'WARN')} | "
                     f"{sum(1 for f in fs if f.severity == 'INFO')} | "
                     f"{', '.join(f'{k}×{v}' for k, v in c.most_common(6))} |")
    lines.append("")
    lines.append("## 规则计数")
    lines.append("")
    for rule, n in rules.most_common():
        lines.append(f"- `{rule}` ×{n}")
    lines.append("")
    lines.append("## 逐单元")
    lines.append("")
    for (site, code), fs in sorted(by_unit.items()):
        crit = sum(1 for f in fs if f.severity == "CRIT")
        warn = sum(1 for f in fs if f.severity == "WARN")
        info = sum(1 for f in fs if f.severity == "INFO")
        lines.append(f"### {site}/{code} — CRIT {crit} / WARN {warn} / INFO {info}")
        for f in sorted(fs, key=lambda x: (x.severity != "CRIT", x.severity != "WARN", x.rule)):
            lines.append(f"- **{f.severity}** `{f.rule}` {f.detail}")
        lines.append("")

    report = "\n".join(lines)
    out = Path(args.out) if args.out else WEB / "build" / "logs" / "learning-audit.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(report, encoding="utf-8")
    if args.json:
        jp = Path(args.json)
        jp.parent.mkdir(parents=True, exist_ok=True)
        jp.write_text(json.dumps({
            "sites": sites,
            "stats": {k: dict(v) for k, v in stats.items()},
            "severity": dict(sev),
            "rules": dict(rules),
            "findings": [f.as_dict() for f in findings],
        }, ensure_ascii=False, indent=2), encoding="utf-8")
    try:
        shown = out.relative_to(WEB)
    except ValueError:
        shown = out
    print(f"[audit-learning] {sum(s['units'] for s in stats.values())} 单元 · "
          f"CRIT {sev['CRIT']} · WARN {sev['WARN']} · INFO {sev['INFO']} → {shown}")
    if args.strict and sev["CRIT"]:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
