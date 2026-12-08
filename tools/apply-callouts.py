#!/usr/bin/env python3
"""给六站内容铺段落级 `:::box` 编号框（2026-12-07，D39）。

规则（只加容器，不改一个字）：
- entry-card/v2：段落以 结论/判据/注意/关键/定义/易错/所以/因此… 开头、30–320 字的**单段**，
  每单元至多 2 个；标签取开头那一类（结论 / 判据 / 注意 / 要点 …）。
- doc-card/v1：标题落在 判据 / 易错 / 易错清单 / 细节与陷阱 / 关键结论 / 常见误解 / 不做什么
  的节，取其第一段（同样 30–320 字），每页至多 2 个。

为什么不用「整节包框」：试过，框会有一屏高，变成大色块，反而没有可读性增益（已回滚）。

用法：
  python3 tools/apply-callouts.py                 # dry-run，打印每站覆盖
  python3 tools/apply-callouts.py --apply         # 写入
  python3 tools/apply-callouts.py --apply math    # 只跑一站
幂等：已含 `:::box` 的节/词条跳过。
"""
import json, glob, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APPLY = '--apply' in sys.argv
SITES = sys.argv[1:] if '--apply' not in sys.argv else [a for a in sys.argv[1:] if a != '--apply']
ROOTS = {
    'math': ROOT / 'json',
    'emath': ROOT / 'emath' / 'json',
    'cs408': ROOT / 'cs408' / 'json',
    'kaoyan': ROOT / 'kaoyan' / 'json',
    'projects': ROOT / 'projects' / 'json',
    'english1': ROOT / 'english1' / 'json',
}
LABELS = [
    ('结论', '结论'), ('判据', '判据'), ('注意', '注意'), ('关键', '关键'),
    ('本质', '本质'), ('前提', '前提'), ('定义', '定义'), ('易错', '易错'),
    ('核心', '要点'), ('难点', '难点'), ('误区', '易错'), ('坑', '易错'),
    ('所以', '要点'), ('因此', '要点'), ('于是', '要点'), ('可见', '要点'),
    ('由此', '要点'), ('综上', '要点'), ('总之', '要点'), ('概括', '要点'),
    ('一句话', '要点'), ('换句话说', '要点'), ('换言之', '要点'), ('这就', '要点'),
    ('必须', '要点'), ('只要', '条件'), ('只需', '条件'), ('设 ', '定义'),
]
EXCLUDE_START = ('#', '|', '- ', '* ', '>', '`', '~', '$$', ':::', '<', '![')

# 两类小节分开处理（2026-12-07 实测）：
#   · 节首是完整结论段的（判据 / 关键结论 / 常见误解 / 不做什么）→ 只框首段；
#   · 整节就是一组并列条目的（易错 / 易错清单 / 细节与陷阱）→ 整节框，
#     因为只框「错答三」会把一条从列表里割出来（踩过）。
DOC_LEAD = {
    '判据': '判据', '关键结论': '结论', '常见误解': '误解', '不做什么': '边界',
}
DOC_LIST = {
    '易错': '易错', '易错清单': '易错', '细节与陷阱': '陷阱',
}

def norm_title(t: str) -> str:
    t = re.sub(r'^[一二三四五六七八九十\d]+\s*[、.．]\s*', '', (t or '').strip())
    return re.split(r'[\s·：:（(]', t)[0].strip()

def plain_len(s: str) -> int:
    s = s.replace('$', '')
    return len(re.sub(r'\s+', '', s))

def wrap(content: str, label: str) -> str:
    return f":::box {label}\n{content.rstrip()}\n:::"


def pick(block: str):
    b = block.strip()
    if not b or '\n' in b or plain_len(b) < 30 or plain_len(b) > 320:
        return None
    if b.startswith(EXCLUDE_START) or '$$' in b or ':::' in b or '\\begin' in b:
        return None
    for key, label in LABELS:
        if b.startswith(key):
            return label, b
    return None

def process(path: Path):
    d = json.loads(path.read_text(encoding='utf-8'))
    entries = d.get('entries') or []
    # 幂等：整单元已有任何 `:::box` 就跳过（一次施工最多 2 个，重跑不再加）
    if any(':::box' in (e.get('content') or '') for e in entries):
        return 0
    picked = 0
    if d.get('schema') == 'doc-card/v1':
        for e in entries:
            if picked >= 2:
                break
            t = norm_title(e.get('title') or '')
            c = e.get('content') or ''
            if not c or ':::box' in c:
                continue
            if t in DOC_LIST:
                # 整节框：超过 1600 字的不框（那是长文，不是清单）
                if plain_len(c) > 1600:
                    continue
                e['content'] = wrap(c, DOC_LIST[t])
                picked += 1
            elif t in DOC_LEAD:
                parts = re.split(r'(\n\s*\n)', c)
                b = parts[0].strip() if parts else ''
                if (b and '\n' not in b and 30 <= plain_len(b) <= 320
                        and not b.startswith(EXCLUDE_START) and '$$' not in b):
                    parts[0] = f':::box {DOC_LEAD[t]}\n{b}\n:::'
                    picked += 1
                    e['content'] = ''.join(parts)
        if picked:
            if APPLY:
                path.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            return picked
        return 0
    for e in entries:
        if picked >= 2:
            break
        c = e.get('content') or ''
        if not c or ':::box' in c:
            continue
        parts = re.split(r'(\n\s*\n)', c)
        for idx in range(0, len(parts), 2):
            got = pick(parts[idx])
            if not got:
                continue
            label, para = got
            parts[idx] = f':::box {label}\n{para}\n:::'
            picked += 1
            break
        else:
            continue
        e['content'] = ''.join(parts)
    if picked:
        if APPLY:
            path.write_text(json.dumps(d, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        return picked
    return 0

total_u = total_b = 0
for site, root in ROOTS.items():
    if SITES and site not in SITES:
        continue
    units = boxes = 0
    for p in sorted(glob.glob(str(root / '**' / '*.json'), recursive=True)):
        if p.endswith('index.json'):
            continue
        n = process(Path(p))
        if n:
            units += 1; boxes += n
    print(f'{site:10s} 单元 {units:4d} · 框 {boxes:4d}')
    total_u += units; total_b += boxes
print(f'合计：{total_u} 单元 / {total_b} 个框' + ('' if APPLY else '（dry-run）'))
