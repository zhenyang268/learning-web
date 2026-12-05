#!/usr/bin/env python
r"""pass 2 确定性校验：结构合规 + 代号/links 存在性 + 数值【待核验】重算回填。

用法（在 learning-web 下）：
  uv run python build/verify_kb.py [code ...]     # 不带参数 = 校验全部生成的 v2 文件（不含 A1.3 v1 样例）
  uv run python build/verify_kb.py --dry-run ...  # 体检模式：只报告，不回填、不写 corrections.json

检查项：
  1. json.tool 可解析
 2. 文件级字段：schema=entry-card/v2、code/chapter/title/src/notebook_commit/entries
 3. 词条必填字段与 type 枚举（9 种）、id 格式与文件 code 前缀一致
 4. tex_ref 区间对象；generated_by 三字段；status=drafted
 5. 禁 difficulty/mastery（模型不许编）
 6. links 只用全库代号清单（build/state/slices.json）
 7. viz 三档写法
 8. 【待核验:expr】重算：python 求值替换为核实值，写回文件；前后值不一致记入纠错日志
     build/state/verify/corrections.json
 9. 【数值一致性】标记前若紧跟 `=`/`≈`/`~` 的断言值，与重算值对照，不符记 CRIT
     （2026-09-24 加固：此前只回填不比对，声称值写错会静默留下）
10. keywords 条数须在 3–7（契约 §2 表格）——越界记 MAJ
11. tex_ref.line_start/line_end 须落在该单元切片行区间内 —— 越界记 MAJ
12. tex_ref.file 须统一为 notebook/<...> 形式 —— 不符记 MAJ
退出码：critical=0 时 0，否则 1。
"""
from __future__ import annotations

import json
import math
import os
import re
import sys
from pathlib import Path

WEB = Path(__file__).resolve().parent.parent
STATE = WEB / "build" / "state"
# 全库代号以 **json/ 实际存在的文件** 为准（2026-10-30 代号重排后：
# slices.json 记的是旧代号（A1.3），它属于生成线的派生物，不能反过来定义「合法代号」，
# 否则重排后每一条 links 都会被误报为「不在全库清单」）。
VALID_CODES = {p.stem for root in (WEB / "json", WEB / "emath" / "json")
               for p in root.rglob("*.json")}
# 单元根：数学系与工程数学都是 entry-card 数据源（emath 里有 21 个 doc-card 由
# build/verify_docs.py 校验，本脚本按 schema 显式跳过并打印计数）。
UNIT_ROOTS = (WEB / "json", WEB / "emath" / "json")
# 其他站点的代号：`links` 指向它们不是缺陷，是**跨站链接**（渲染成真 `<a>`，见
# `src/subjects.ts` 的 `crossSiteLinkOf`）。数学站拆出工程数学（2026-11-17）后，
# 这两根之间的 links 一直是跨站引用；原先只认 json/ 的代号，于是 1560 条假 CRIT。
OTHER_SITE_CODES = {
    p.stem
    for root in ("emath/json", "cs408/json", "kaoyan/json", "projects/json", "english1/json")
    for p in (WEB / root).rglob("*.json")
    if p.name != "index.json"
}
CROSS_LINK_HITS = 0

# slices.json 是生成线的派生物、**不入库**（.gitignore: build/state/）。
# 换台机器 clone 下来它就不存在 —— 原先在模块级直接 read_text 会直接崩，
# 或（更糟）被误以为「区间校验通过了」。这里显式降级并在运行时打印跳过提示。
_SLICES_PATH = STATE / "slices.json"
RANGE_CHECK = _SLICES_PATH.exists()
SLICES = {"units": []} if not RANGE_CHECK else json.loads(_SLICES_PATH.read_text(encoding="utf-8"))
SLICE_RANGE = {u["code"]: (u["line_start"], u["line_end"]) for u in SLICES["units"]}
SLICE_FILE = {u["code"]: u["file"] for u in SLICES["units"]}

def norm_tex_file(f: str) -> str:
    """统一成 notebook/<...>.tex 形式（切片清单存裸名，历史产物两种写法混用）。"""
    return f if f.startswith("notebook/") else f"notebook/{f}"

CODE_RE = re.compile(r"^[A-Za-z]+\d+(\.\d+)?$")
ID_RE = re.compile(r"^[A-Za-z]+\d+(\.\d+)?:[a-z0-9-]+\.[a-z0-9-]+$")
TYPES = {"statement", "proof", "intuition", "extension", "counterexample",
         "comparison", "application", "viz", "probe"}
MARK_RE = re.compile(r"【待核验:([^】]+)】")
# 任意待核验/已核验标记（含空壳与畸形）：用于「有标记但拿不出表达式」的体检
ANY_MARK_RE = re.compile(r"【(待核验|已核验)([^】]{0,120})】")
# 畸形标记：标记起点之后 300 字符内（不跨行、不跨下一个标记）找不到 】 收尾
BAD_MARK_RE = re.compile(r"【(?:待核验|已核验)(?![^【\n]{0,300}】)")
# 回填后仍残留的未处理标记
LEFTOVER_RE = re.compile(r"【待核验")
# 标记前紧邻的断言值（要求有 =/≈/~ 之类的关系符，避免把 "取 n=10" 里的参数当断言）
CLAIM_RE = re.compile(r"[=≈≃~]\s*(-?\d[\d,]*(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*[$\s*）)】」。，,]*$")

SAFE_ENV = {
    "__builtins__": {},
    "sum": sum, "range": range, "abs": abs, "min": min, "max": max,
    "int": int, "float": float, "round": round, "len": len,
    "sorted": sorted, "enumerate": enumerate, "zip": zip,
    "all": all, "any": any, "True": True, "False": False,
    "sqrt": math.sqrt, "pi": math.pi, "e": math.e, "exp": math.exp,
    "log": math.log, "log2": math.log2, "log10": math.log10,
    "sin": math.sin, "cos": math.cos, "tan": math.tan,
    # 双曲（2026-09-25 K4/M1 实测：统计力学的 Z=1/(2 sinh(βħω/2)) 需要）
    "sinh": math.sinh, "cosh": math.cosh, "tanh": math.tanh,
    # 反三角与角度换算（2026-09-25 J3 实测：此前缺白名单，被迫把角度断言
    # 改写成「其三角函数值」这种绕行写法；补上后可直接写 asin/atan/degrees）
    "asin": math.asin, "acos": math.acos, "atan": math.atan,
    "atan2": math.atan2, "degrees": math.degrees, "radians": math.radians,
    "gamma": math.gamma, "lgamma": math.lgamma, "erf": math.erf,
    "erfc": math.erfc, "factorial": math.factorial, "inf": math.inf,
    # 组合与连乘（2026-09-25 L1 实测：Fock 空间态计数 C(n+d-1,d-1) / C(d,n) 需要）
    "comb": math.comb, "perm": math.perm, "prod": math.prod,
    "asinh": math.asinh, "acosh": math.acosh, "atanh": math.atanh,
    "deg": math.degrees,
    # 模型常写 math.pi / math.sqrt(...) 前缀形式（2026-09-24 H5 实测 13 处）
    "math": math,
}
SAFE_TOKEN = re.compile(r"""^[\w\s+\-*/%^<>=!,:.\[\]()'"~&|]+$""")

def eval_expr(expr: str):
    e = expr.replace("^", "**")
    if not SAFE_TOKEN.match(e):
        raise ValueError(f"表达式含非法字符: {expr}")
    return eval(e, dict(SAFE_ENV))  # noqa: S307 —— 白名单受限求值

def fmt(v) -> str:
    if isinstance(v, bool):
        return str(v)
    if isinstance(v, int):
        return str(v)
    # 二元组/列表 = 向量值验证（2026-09-24 H8.1 实测：【待核验:(1-0.5*1, 0-0.5*1)】）
    if isinstance(v, (tuple, list)):
        return "(" + ", ".join(fmt(x) for x in v) + ")"
    if not isinstance(v, float):
        return str(v)  # 兜底：Decimal 等数值类型不崩
    if abs(v - round(v)) < 1e-12:
        return str(round(v))
    return f"{v:.12g}"

def close_enough(claimed: float, actual: float) -> bool:
    """声称值与重算值是否一致。允许 1/100/0.01 三种尺度（把「占比 0.83%」写成 0.83 这种情况放过）。"""
    for scale in (1.0, 100.0, 0.01):
        target = actual * scale
        if abs(claimed - target) <= 1e-2 * max(1.0, abs(target)):
            return True
    return False

def check_claim(text_before: str):
    """从标记前的文本里取断言值。取不到（没有关系符）返回 None。

    先把**已经出现过的标记整段删掉**再找（2026-10-30 修）：
    相邻两个标记 `…【待核验:-(10>=5)】【待核验:-(10>=11)】` 时，前一个标记的表达式里
    自带 `=5)`，会被 CLAIM_RE 当成「声称值 5」，于是与后一个标记的重算值 0 冲突出 CRIT。
    那是校验器自己的假阳性（A1.3:mct.nonneg 实测），不是数据错。
    """
    text_before = re.sub(r"【[^】]*】", "", text_before)
    m = CLAIM_RE.search(text_before)
    if not m:
        return None
    try:
        return float(m.group(1).replace(",", ""))
    except ValueError:
        return None

def has_stray_double_backslash(text: str) -> bool:
    """content 里出现 KaTeX 环境之外的 `\\\\` 基本等于 JSON 过度转义（写成了 \\\\\\\\sqrt）。"""
    stripped = re.sub(r"\\begin\{[a-zA-Z*]+\}.*?\\end\{[a-zA-Z*]+\}", "", text, flags=re.S)
    return "\\\\" in stripped

def verify_file(path: Path) -> list[str]:
    errs: list[str] = []
    code = path.stem
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"CRIT {path}: JSON 解析失败 {exc}"]

    if data.get("schema") != "entry-card/v2":
        errs.append(f"CRIT {code}: schema 应为 entry-card/v2")
    for k in ("code", "chapter", "title", "src", "notebook_commit", "entries"):
        if k not in data:
            errs.append(f"CRIT {code}: 缺文件级字段 {k}")
    if errs and any(e.startswith("CRIT") for e in errs):
        return errs

    prefix = data["code"]
    if prefix != code:
        errs.append(f"CRIT {code}: 文件名与 code 字段({prefix})不一致")
    slo, shi = SLICE_RANGE.get(prefix, (None, None))
    for ent in data["entries"]:
        eid = ent.get("id", "?")
        if not ID_RE.match(eid):
            errs.append(f"CRIT {code}: id 格式非法 {eid}")
        elif not eid.startswith(prefix + ":"):
            errs.append(f"CRIT {code}: id 前缀({eid.split(':')[0]})与文件 code({prefix})不符")
        if ent.get("type") not in TYPES:
            errs.append(f"CRIT {code}: type 非法 {ent.get('type')}")
        for k in ("title", "subject", "keywords", "content", "status"):
            if k not in ent:
                errs.append(f"CRIT {code} {eid}: 缺字段 {k}")
        if not ent.get("content"):
            errs.append(f"CRIT {code} {eid}: content 为空")
        elif has_stray_double_backslash(ent["content"]):
            errs.append(f"MAJ {code} {eid}: content 含环境外的双反斜杠（疑似 JSON 过度转义）")
        if isinstance(ent.get("content"), str) and BAD_MARK_RE.search(ent["content"]):
            errs.append(f"CRIT {code} {eid}: 数值标记未用 】 收尾（写成 ] / ) 会静默漏过回填）")
        # 空壳/畸形标记（2026-10-29 体检新增）：GEN_BRIEF §2.4 禁写「【待核验】」——
        # 没有表达式就无法重算，等于把一条**永远未核验**的数值断言留在正文里给用户看。
        # 此前 verify_file 只查「】 缺失」与「求值失败」，这类标记一路静默通过。
        if isinstance(ent.get("content"), str):
            for mm in ANY_MARK_RE.finditer(ent["content"]):
                head, body = mm.group(1), mm.group(2)
                if head == "待核验":
                    ok = re.match(r"^:[^】：]+$", body) is not None
                else:
                    ok = re.match(r"^:[^】]*\|.+$", body) is not None
                if not ok:
                    errs.append(f"MAJ {code} {eid}: 空壳/畸形数值标记 {mm.group(0)[:24]}"
                                f"（无表达式，无法重算回填）")
        if ent.get("status") != "drafted":
            errs.append(f"CRIT {code} {eid}: status 应为 drafted")
        kw = ent.get("keywords")
        if isinstance(kw, list) and not (3 <= len(kw) <= 7):
            errs.append(f"MAJ {code} {eid}: keywords 应 3–7 条，实为 {len(kw)}")
        gb = ent.get("generated_by")
        if not (isinstance(gb, dict) and set(gb) >= {"model", "date", "reviewed"}):
            errs.append(f"CRIT {code} {eid}: generated_by 缺字段")
        tr = ent.get("tex_ref")
        if tr is not None and not (isinstance(tr, dict) and "file" in tr
                                   and isinstance(tr.get("line_start"), int)
                                   and isinstance(tr.get("line_end"), int)):
            errs.append(f"MAJ {code} {eid}: tex_ref 应为 {{file,line_start,line_end}} 或 null")
        elif tr is not None and RANGE_CHECK and prefix in SLICE_FILE:
            # 没有 slices.json、或该代号不在切片表里 → **不做**区间/文件一致性校验
            # （而不是静默当通过，更不是拿空串去比出 2900 条假 MAJ）：
            # 2026-10-30 代号重排后，slices.json 记的全是旧代号（A1.3），
            # 对不上就说明基准已过期，由 main() 统一打印一次提示。
            want = norm_tex_file(SLICE_FILE.get(prefix, ""))
            if want and tr.get("file") != want:
                errs.append(f"MAJ {code} {eid}: tex_ref.file 应为 {want}，实为 {tr.get('file')}")
            if slo is not None and not (slo <= tr["line_start"] <= tr["line_end"] <= shi):
                errs.append(f"MAJ {code} {eid}: tex_ref {tr['line_start']}-{tr['line_end']}"
                            f" 越出切片区间 {slo}-{shi}")
        for bad in ("difficulty", "mastery"):
            if bad in ent:
                errs.append(f"CRIT {code} {eid}: 模型不许写 {bad}")
        for lk in ent.get("links", []):
            if lk in VALID_CODES:
                continue
            if lk in OTHER_SITE_CODES:
                global CROSS_LINK_HITS
                CROSS_LINK_HITS += 1
                continue
            errs.append(f"CRIT {code} {eid}: link 不在全库清单 {lk}")
        viz = ent.get("viz")
        if viz is not None:
            if not isinstance(viz, dict):
                errs.append(f"MAJ {code} {eid}: viz 非对象")
            elif viz.get("status") == "planned-backend":
                if "rationale" not in viz or "module" in viz:
                    errs.append(f"MAJ {code} {eid}: viz 档2 只应有 status/rationale/params_hint")
            elif viz.get("source") == "frontend":
                if not {"module", "version", "params_hint"} <= set(viz):
                    errs.append(f"MAJ {code} {eid}: viz 档1 缺 module/version/params_hint")
            else:
                errs.append(f"MAJ {code} {eid}: viz 既非档1 也非档2 写法")
    return errs

def settle_numerics(path: Path, corrections: list, dry: bool = False) -> list[str]:
    """重算【待核验:expr】并回填，同时对照标记前的断言值。无标记时不动文件。

    dry=True（体检模式）时只重算与比对，**不写回文件**，但仍把「本应回填多少处」记入 corrections，
    这样体检能报出「32 个文件积压了 N 处未回填」而不擅自改动内容。
    """
    text = path.read_text(encoding="utf-8")
    if "【待核验:" not in text:
        return []
    errs: list[str] = []
    mismatches: list = []

    def repl(m: re.Match) -> str:
        expr = m.group(1).strip()
        try:
            val = eval_expr(expr)
        except Exception as exc:
            errs.append(f"CRIT {path.stem}: 待核验表达式无法求值 {expr!r} ({exc})")
            return m.group(0)
        if isinstance(val, (tuple, list)):
            # 向量值验证：无法与单一声称值数值比对，只做格式化回填
            return f"【已核验:{fmt(val)}|{expr}】"
        claimed = check_claim(m.string[:m.start()])
        if claimed is not None and not close_enough(claimed, val):
            mismatches.append({"expr": expr, "claimed": claimed, "actual": val})
            errs.append(f"CRIT {path.stem}: 数值不符 声称 {claimed:g} vs 重算 {fmt(val)}"
                        f"  ← {expr}")
        # 回填为核实值
        return f"【已核验:{fmt(val)}|{expr}】"

    new_text = MARK_RE.sub(repl, text)
    if LEFTOVER_RE.search(new_text):
        errs.append(f"CRIT {path.stem}: 回填后仍残留【待核验】标记（表达式无法求值，或 】 未闭合）")
    if new_text != text:
        # 校验替换后 JSON 仍合法再写回
        try:
            json.loads(new_text)
        except Exception:
            errs.append(f"CRIT {path.stem}: 数值回填后 JSON 失效（不写回）")
            return errs
        # 记录回填与纠错审计
        before = [(m.start(), m.group(1)) for m in MARK_RE.finditer(text)]
        if dry:
            corrections.append({"file": str(path.relative_to(WEB)), "markers": len(before),
                                "mismatches": mismatches, "dry_run": True})
            return errs
        path.write_text(new_text, encoding="utf-8")
        corrections.append({"file": str(path.relative_to(WEB)), "markers": len(before),
                            "mismatches": mismatches})
    return errs

def main() -> None:
    if not RANGE_CHECK:
        print(f"注意：{_SLICES_PATH.relative_to(WEB)} 不存在（生成线派生物，不入库）——"
              f" 跳过 tex_ref 的行区间与文件一致性校验；其余检查照常。")
    elif not (VALID_CODES & set(SLICE_FILE)):
        print("注意：slices.json 里的代号与当前 json/ 完全不重合（代号重排前的旧表）——"
              " 区间校验对本库已失效，已跳过；tex_ref 保留为溯源线索即可。")
    argv = sys.argv[1:]
    dry = "--dry-run" in argv
    out_path = None
    if "--out" in argv:
        i = argv.index("--out")
        out_path = Path(argv[i + 1]) if i + 1 < len(argv) else None
    args = [a for a in argv if not a.startswith("--")]
    if out_path:
        args = [a for a in args if a != str(out_path)]
    if args:
        def resolve(a: str) -> Path:
            ch = a.split(".")[0]
            for root in UNIT_ROOTS:
                p = root / ch / f"{a}.json"
                if p.exists():
                    return p
            return UNIT_ROOTS[0] / ch / f"{a}.json"
        files = [resolve(a) for a in args]
    else:
        files = sorted(p for root in UNIT_ROOTS for p in root.rglob("*.json")
                       if p.name != "A1.3.json")
    (STATE / "verify").mkdir(parents=True, exist_ok=True)
    corrections: list = []
    all_errs: list[str] = []
    skipped_docs: list[Path] = []
    for f in files:
        if not f.exists():
            all_errs.append(f"CRIT {f}: 文件不存在")
            continue
        # 2026-11-14：json/ 里并存两种 schema。doc-card/v1 由 build/verify_docs.py 校验，
        # 这里**显式跳过并打印计数** —— 静默跳过等于「跳过 → 假装通过」。
        try:
            if json.loads(f.read_text(encoding="utf-8")).get("schema") == "doc-card/v1":
                skipped_docs.append(f)
                continue
        except Exception:  # noqa: BLE001 - 解析失败交给 verify_file 报 CRIT
            pass
        all_errs += verify_file(f)
        all_errs += settle_numerics(f, corrections, dry=dry)
    if not dry:
        (STATE / "verify" / "corrections.json").write_text(
            json.dumps(corrections, ensure_ascii=False, indent=1), encoding="utf-8")
    crit = [e for e in all_errs if e.startswith("CRIT")]
    maj = [e for e in all_errs if e.startswith("MAJ")]
    for e in all_errs:
        print(e)
    n_mark = sum(c["markers"] for c in corrections)
    n_bad = sum(len(c["mismatches"]) for c in corrections)
    if skipped_docs:
        print(f"SKIP {len(skipped_docs)} 个 doc-card/v1（由 build/verify_docs.py 校验）")
    if CROSS_LINK_HITS:
        # 跨站 links 不计错，但要**打印**：静默放过 = 以后分不清「本来就跨站」与「代号打错、另一站碰巧有」
        print(f"跨站 links {CROSS_LINK_HITS} 条（目标在 emath / cs408 / kaoyan / projects / english1 等根，按设计不算 CRIT）")
    print(f"\n== {len(files)} 文件：CRIT {len(crit)} · MAJ {len(maj)} · 数值回填 {n_mark} 处"
          f"（其中不一致 {n_bad}）{'  [dry-run 未写回]' if dry else ''} ==")
    if out_path:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps({
            "generated": __import__("datetime").datetime.now().isoformat(timespec="seconds"),
            "dry_run": dry,
            "files": len(files),
            "crit": len(crit),
            "maj": len(maj),
            "marker_backlog": n_mark,
            "mismatches": n_bad,
            "errors": all_errs,
            "corrections": corrections,
        }, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"报告：{out_path}")
    sys.exit(1 if crit else 0)

if __name__ == "__main__":
    main()
