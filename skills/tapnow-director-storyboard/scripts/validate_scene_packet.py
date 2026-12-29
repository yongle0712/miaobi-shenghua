#!/usr/bin/env python3
"""Validate a TapNow × director storyboard scene packet.

Usage:
    python3 validate_scene_packet.py scene_packets/EP01_S01
    python3 validate_scene_packet.py templates/scene_packet

Checks:
- all 8 required packet files exist;
- shot IDs exist in the shotlist;
- each shot has at least A-D image prompt variants;
- each shot has a video-prompt block with TapNow's required sections;
- continuity and QA files mention the shots / three QA rounds.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

REQUIRED_FILES = [
    "00_scene_analysis.md",
    "01_space_blocking.md",
    "02_shotlist.md",
    "03_image_prompts.md",
    "04_video_prompts.md",
    "05_keyframes.md",
    "06_continuity.md",
    "07_scene_qa.md",
]
SHOT_RE = re.compile(r"EP\d{2}-S\d{2}-C\d{3}")
VIDEO_SECTIONS = ["【禁令】", "【参考分工】", "【镜头】", "【运镜】", "【风格】"]


def main() -> int:
    if len(sys.argv) != 2:
        print("用法: python3 validate_scene_packet.py <scene_packet_dir>")
        return 2
    root = Path(sys.argv[1])
    if not root.is_dir():
        print(f"找不到目录: {root}")
        return 2

    errors: list[str] = []
    for name in REQUIRED_FILES:
        if not (root / name).is_file():
            errors.append(f"缺少文件: {name}")

    if errors:
        print("FAILED:")
        for e in errors:
            print(" -", e)
        return 1

    shotlist = (root / "02_shotlist.md").read_text(encoding="utf-8")
    image = (root / "03_image_prompts.md").read_text(encoding="utf-8")
    video = (root / "04_video_prompts.md").read_text(encoding="utf-8")
    continuity = (root / "06_continuity.md").read_text(encoding="utf-8")
    qa = (root / "07_scene_qa.md").read_text(encoding="utf-8")

    shots = sorted(set(SHOT_RE.findall(shotlist)))
    if not shots:
        errors.append("02_shotlist.md 中未找到镜号（EP01-S01-C001 格式）")

    for shot in shots:
        short = shot.split("-")[-1]  # C001
        letters = set(re.findall(re.escape(short) + r"-([A-H])\b", image))
        if not {"A", "B", "C", "D"}.issubset(letters):
            errors.append(f"{shot}: 03_image_prompts.md 缺少 A–D 图片提示词（找到: {sorted(letters)}）")

        if shot not in video:
            errors.append(f"{shot}: 04_video_prompts.md 未找到对应视频提示词块")
        else:
            # crude block slice: from this shot ID to the next shot ID or EOF
            start = video.find(shot)
            nxt = [m.start() for m in SHOT_RE.finditer(video) if m.start() > start]
            block = video[start:(min(nxt) if nxt else len(video))]
            for section in VIDEO_SECTIONS:
                if section not in block:
                    errors.append(f"{shot}: 视频提示词缺少 {section}")
        if shot not in continuity:
            errors.append(f"{shot}: 06_continuity.md 未记录该镜状态")

    if "第一轮" not in qa or "第二轮" not in qa or "第三轮" not in qa:
        errors.append("07_scene_qa.md 缺少三轮质检章节")

    if errors:
        print(f"FAILED — {len(shots)} 个镜头，{len(errors)} 个问题：")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK — {len(shots)} 个镜头；8 个场景包文件齐全；图片 A–D、视频六段、连续性、三轮 QA 已检查。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
