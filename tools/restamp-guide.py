#!/usr/bin/env python3
"""重算 guide 卡的 `source.unitSha`（2026-12-07，D40）。

单元 json 改了内容之后，导读卡里记录的单元 sha 就过期了；`check:guide` 会按
「sha 漂移」报 CRIT。这是**预期的**：guide 的判据就是「我读的是这一版单元」。
本脚本只改这一个字段，不动正文、不动 note/talk 历史源。

用法：
  python3 tools/restamp-guide.py            # dry-run，打印要改几处
  python3 tools/restamp-guide.py --apply    # 写入
幂等：已一致的不写。
"""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APPLY = '--apply' in sys.argv

changed = 0
for p in sorted((ROOT / 'guide').rglob('*.json')):
    if p.name.startswith('_'):
        continue
    data = json.loads(p.read_text(encoding='utf-8'))
    src = data.get('source')
    if not isinstance(src, dict):
        continue
    unit = src.get('unit')
    if not unit:
        continue
    target = ROOT / unit
    if not target.exists():
        continue
    sha = hashlib.sha256(target.read_bytes()).hexdigest()[:12]
    if sha == src.get('unitSha'):
        continue
    src['unitSha'] = sha
    if APPLY:
        p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    changed += 1

print(f'restamp-guide: {changed} 处' + ('' if APPLY else '（dry-run）'))
