#!/usr/bin/env python3
"""Check that a director-storyboard prompt pack has every required field per shot.

Usage:
    python3 validate_prompt_pack.py 06_prompt_pack.md

The script is deliberately dependency-free. It looks for shot blocks introduced by
``【镜号】`` (with or without a leading Markdown heading) and checks the ten fields
from the skill's standard prompt template.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

REQUIRED = [
    "镜头叙事目的",
    "首帧画面",
    "人物动作",
    "人物表演",
    "摄影机运动",
    "场景与光影",
    "尾帧画面",
    "声音设计",
    "连续性约束",
    "负面提示词",
]


def split_blocks(text: str) -> list[tuple[str, str]]:
    pattern = re.compile(r"(?m)^#{0,4}\s*【镜号】\s*(.+?)\s*$")
    matches = list(pattern.finditer(text))
    blocks: list[tuple[str, str]] = []
    for i, match in enumerate(matches):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        blocks.append((match.group(1).strip(), text[match.start():end]))
    return blocks


def main() -> int:
    if len(sys.argv) != 2:
        print("用法: python3 validate_prompt_pack.py <提示词包.md>")
        return 2
    path = Path(sys.argv[1])
    if not path.is_file():
        print(f"找不到文件: {path}")
        return 2
    text = path.read_text(encoding="utf-8")
    blocks = split_blocks(text)
    if not blocks:
        print("未找到镜头块。请用 '【镜号】EP01-S01-C001' 作为每个镜头的开头。")
        return 1

    errors: list[str] = []
    seen: dict[str, int] = {}
    for shot_id, block in blocks:
        seen[shot_id] = seen.get(shot_id, 0) + 1
        for field in REQUIRED:
            if field not in block:
                errors.append(f"{shot_id}: 缺少字段「{field}」")
        if "镜头叙事目的" in block and len(block.strip()) < 80:
            errors.append(f"{shot_id}: 内容过短，提示词可能未填完整")

    for shot_id, count in seen.items():
        if count > 1:
            errors.append(f"{shot_id}: 镜号重复出现 {count} 次")

    if errors:
        print(f"FAILED — {len(blocks)} 个镜头，发现 {len(errors)} 个问题：")
        for error in errors:
            print(" -", error)
        return 1

    print(f"OK — {len(blocks)} 个镜头，模板字段齐全，镜号无重复。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
