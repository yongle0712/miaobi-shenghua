#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Validate a 即梦短剧工作室 剧本→资产→分镜 production package.

Usage:
  python3 validate_package.py <package_dir> --mode full|script|assets|storyboard|review
                              [--draft] [--strict] [--json]

This script checks structure and a few high-value consistency rules only.
It does not judge creative quality, call the 即梦 website, or verify live model/price.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path

VALID_MODES = {"full", "script", "assets", "storyboard", "review"}
PLACEHOLDERS = ("待填", "待补", "TODO", "TBD")
ALLOWED_RATIOS = {"21:9", "16:9", "4:3", "1:1", "3:4", "9:16"}
SHOT_RE = re.compile(r"^EP\d{2,}-C\d{3}$")
PROMPT_RE = re.compile(r"^PT-EP\d{2,}-C\d{3}$")


class Report:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.info: list[str] = []

    def err(self, msg: str) -> None:
        self.errors.append(msg)

    def warn(self, msg: str) -> None:
        self.warnings.append(msg)

    def note(self, msg: str) -> None:
        self.info.append(msg)


def read_text(path: Path, r: Report) -> str:
    if not path.is_file():
        r.err(f"缺少文件：{path}")
        return ""
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        r.err(f"文件不是 UTF-8：{path}")
        return ""
    if not text.strip():
        r.err(f"文件为空：{path}")
    return text


def has_placeholder(text: str) -> bool:
    return any(p in text for p in PLACEHOLDERS)


def parse_brief(path: Path, r: Report) -> dict:
    text = read_text(path, r)
    if not text:
        return {}
    if has_placeholder(text):
        r.err("00_brief.md 仍有占位符（待填/待补/TODO/TBD）")
    m = re.search(r"```ya?ml\s*(.*?)```", text, flags=re.S | re.I)
    block = m.group(1) if m else text
    data: dict[str, str] = {}
    for line in block.splitlines():
        mm = re.match(r"^([A-Za-z_][A-Za-z0-9_]*):\s*(.*?)\s*$", line)
        if not mm:
            continue
        key, val = mm.groups()
        # strip inline comment (values we require never contain ' #')
        val = re.sub(r"\s+#.*$", "", val).strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in "\"'":
            val = val[1:-1]
        data[key] = val
    if not m:
        r.warn("00_brief.md 未找到 ```yaml 代码块；已尝试按全文键值行解析。")
    return data


def check_brief(data: dict, mode: str, draft: bool, r: Report) -> None:
    if not data:
        return
    required = ["project", "slug", "mode", "source_mode", "episode_count",
                "episode_target_seconds", "planning_cap_seconds", "planning_status",
                "aspect_ratio", "style", "localization"]
    for k in required:
        if k not in data or not str(data[k]).strip():
            r.err(f"00_brief 缺字段：{k}")
    try:
        ec = int(data.get("episode_count", ""))
        if not 1 <= ec <= 100:
            r.err("episode_count 必须在 1–100（即梦主输入集数范围，B级规则）")
    except Exception:
        r.err("episode_count 不是整数")
    try:
        et = float(data.get("episode_target_seconds", ""))
        if et <= 0 or not math.isfinite(et):
            r.err("episode_target_seconds 必须是正数")
    except Exception:
        r.err("episode_target_seconds 不是数字")
    cap_s = data.get("planning_cap_seconds", "")
    if cap_s not in {"15", "30"}:
        r.err("planning_cap_seconds 只能是 15 或 30")
    status = data.get("planning_status", "")
    if status not in {"已确认", "待确认"}:
        r.err("planning_status 只能填：已确认 或 待确认")
    if mode in {"storyboard", "full"}:
        if status != "已确认":
            msg = "进入精细分镜需 planning_status: 已确认（页面选定 15s/30s 后不可改）"
            if draft:
                r.warn("草案模式：" + msg)
            else:
                r.err(msg + "；如只交草案请加 --draft")
    ratio = data.get("aspect_ratio", "")
    if ratio and ratio not in ALLOWED_RATIOS:
        r.err(f"aspect_ratio 不在允许值 {sorted(ALLOWED_RATIOS)}：{ratio!r}")
    if data.get("localization") and data["localization"] not in {"国内剧本", "出海剧本", "待确认"}:
        r.warn("localization 建议写 国内剧本/出海剧本/待确认")
    if data.get("style", "").strip() in {"待确认", "待定", "TBD", ""}:
        r.warn("style 尚未确认；页面未选风格继续生成会触发一致性确认，提交前请由用户决定。")
    for k in ("story_model", "image_model", "video_model"):
        if k in data and data[k] not in {"页面当前值待确认", "待确认", "不锁定"} and not draft:
            r.note(f"{k}={data[k]!r}：请确保这是用户确认值，本技能不核验实时模型。")
    if mode and data.get("mode") and data["mode"] != mode:
        r.warn(f"00_brief 的 mode={data['mode']!r} 与命令行 --mode={mode!r} 不一致")


def check_story_bible(text: str, r: Report) -> None:
    required = ["故事类型与受众", "核心梗", "一句话故事", "故事梗概", "人物小传", "故事树", "钩子与反转台账"]
    for s in required:
        if s not in text:
            r.err(f"01_story_bible 缺区块：{s}")
    if has_placeholder(text):
        r.err("01_story_bible 仍有占位符（待填/待补/TODO/TBD）")
    # minimal content after headings
    if len(text) < 350:
        r.warn("01_story_bible 内容很短，请确认不是只有标题。")


def check_outline(text: str, episode_count: int | None, r: Report) -> None:
    if "分集大纲" not in text:
        r.err("02_episode_outline 缺少标题/说明")
    if has_placeholder(text):
        r.err("02_episode_outline 仍有占位符（待填/待补/TODO/TBD）")
    rows = re.findall(r"^\|\s*(EP\d{2,})\s*\|", text, flags=re.M)
    if not rows:
        r.err("02_episode_outline 没有找到以 EP01/EP02... 开头的表格行")
    elif len(rows) < 1:
        r.err("02_episode_outline 至少需要 1 集")
    if episode_count and rows and len(rows) != episode_count:
        r.warn(f"大纲集数 {len(rows)} 与 brief episode_count={episode_count} 不一致（若为分阶段规划请说明）")


def check_script_file(text: str, path: Path, r: Report) -> None:
    if not re.search(r"^##\s*场\s*\d+", text, flags=re.M):
        r.err(f"{path.name} 缺少 `## 场N｜...` 场景头")
    if "本场目的" not in text:
        r.err(f"{path.name} 缺少 `本场目的`")
    if has_placeholder(text):
        r.err(f"{path.name} 仍有占位符（待填/待补/TODO/TBD）")
    if len(text) < 300:
        r.warn(f"{path.name} 正文很短（<300字符），请确认不是只有骨架。")


def split_sections(text: str, pattern: str) -> list[tuple[str, str]]:
    ms = list(re.finditer(pattern, text, flags=re.M))
    out: list[tuple[str, str]] = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(text)
        out.append((m.group(1), text[m.start():end]))
    return out


def check_characters(text: str, r: Report) -> None:
    if has_placeholder(text):
        r.err("04_assets/characters.md 仍有占位符")
    cards = split_sections(text, r"^##\s+(C\d{3})\b.*$")
    if not cards:
        r.err("04_assets/characters.md 至少需要一张 `## C001｜...` 角色卡")
    seen = set()
    for cid, block in cards:
        if cid in seen:
            r.err(f"重复角色ID：{cid}")
        seen.add(cid)
        for need in ("不变锚点", "禁止漂移"):
            if need not in block:
                r.err(f"{cid} 缺字段/区块：{need}")
        if "服装" not in block and "状态" not in block:
            r.warn(f"{cid} 未写服装/状态版本")
        if len(block) < 120:
            r.warn(f"{cid} 角色卡很短（<120字符）")


def check_scenes_props(text: str, r: Report) -> None:
    if has_placeholder(text):
        r.err("04_assets/scenes_props.md 仍有占位符")
    scenes = split_sections(text, r"^##\s+(L\d{3})\b.*$")
    props = split_sections(text, r"^##\s+(P\d{3})\b.*$")
    if not scenes:
        r.err("04_assets/scenes_props.md 至少需要一张 `## L001｜...` 场景卡")
    if not props:
        r.warn("04_assets/scenes_props.md 未找到 `Pxxx` 道具卡；若确认无关键道具可忽略，否则请补。")
    for lid, block in scenes:
        for need in ("空间结构", "主光"):
            if need not in block:
                r.warn(f"{lid} 场景卡缺字段/区块：{need}")
        if len(block) < 100:
            r.warn(f"{lid} 场景卡很短")
    for pid, block in props:
        if "流转" not in block and "初始" not in block:
            r.warn(f"{pid} 道具卡未写初始位置/流转")
        if len(block) < 80:
            r.warn(f"{pid} 道具卡很短")


def check_asset_prompts(text: str, r: Report) -> None:
    if has_placeholder(text):
        r.err("04_assets/asset_prompts.md 仍有占位符")
    blocks = split_sections(text, r"^###\s+(AP-[A-Z0-9-]+)\b.*$")
    if not blocks:
        r.err("04_assets/asset_prompts.md 至少需要一张 `### AP-C001-...` 提示卡")
    seen = set()
    for aid, block in blocks:
        if aid in seen:
            r.err(f"重复提示卡ID：{aid}")
        seen.add(aid)
        for need in ("用途", "画面提示词", "负面约束"):
            if need not in block:
                r.err(f"{aid} 缺字段：{need}")
        m = re.search(r"画面提示词[^\n]*[:：]\s*(.*)", block)
        if not m or len(m.group(1).strip()) < 12:
            r.err(f"{aid} 的画面提示词为空或过短")


def parse_time_header(text: str, label: str) -> float | None:
    m = re.search(re.escape(label) + r"[^\n]*?([0-9]+(?:\.[0-9]+)?)", text)
    return float(m.group(1)) if m else None


def check_storyboard_file(path: Path, text: str, cap: int | None, r: Report) -> set[str]:
    if has_placeholder(text):
        r.err(f"{path.name} 仍有占位符（待填/待补/TODO/TBD）")
    m = re.search(r"规划方式[^\n]*?(\d{1,2})\s*s\s*上限\s*/\s*片段", text)
    doc_cap = int(m.group(1)) if m else None
    if doc_cap not in {15, 30}:
        r.err(f"{path.name} 无法识别规划方式；请写 `- **规划方式：** 15s 上限/片段` 或 30s")
    elif cap and doc_cap != cap:
        r.err(f"{path.name} 规划方式 {doc_cap}s 与 00_brief planning_cap_seconds={cap} 不一致")
    target = parse_time_header(text, "本集目标时长（秒）：")
    declared = parse_time_header(text, "本集分镜合计（秒）：")
    if target is None:
        r.warn(f"{path.name} 未找到/无法解析“本集目标时长（秒）：”")
    if declared is None:
        r.warn(f"{path.name} 未找到/无法解析“本集分镜合计（秒）：”")
    shots: dict[str, float] = {}
    total = 0.0
    in_main_table = False
    for lineno, line in enumerate(text.splitlines(), 1):
        stripped = line.strip()
        if not in_main_table:
            if stripped.startswith("|") and "镜号" in stripped and "场次/场景ID" in stripped and "提示词ID" in stripped:
                in_main_table = True
            continue
        if not stripped.startswith("|"):
            break
        line = stripped
        cells = [c.strip() for c in line.strip().split("|")[1:-1]]
        if not cells or set("".join(cells)) <= {"-", ":", " "}:
            continue
        if not cells or not re.match(r"^EP\d{2,}-C\d{3}$", cells[0]):
            if len(cells) == 13:
                r.err(f"{path.name}:{lineno} 主分镜表存在格式异常的镜号：{cells[0]!r}")
            continue
        sid = cells[0]
        if len(cells) != 13:
            r.err(f"{path.name}:{lineno} 镜号 {sid} 列数为 {len(cells)}，应为 13")
            continue
        try:
            dur = float(cells[2])
        except Exception:
            r.err(f"{path.name}:{lineno} 镜号 {sid} 时长不是数字：{cells[2]!r}")
            continue
        if dur <= 0 or not math.isfinite(dur):
            r.err(f"{path.name}:{lineno} 镜号 {sid} 时长必须为正数")
        if sid in shots:
            r.err(f"{path.name}:{lineno} 重复镜号：{sid}")
        shots[sid] = dur
        total += dur
        if not cells[3] or cells[3] in PLACEHOLDERS:
            r.err(f"{path.name}:{lineno} 镜号 {sid} 缺叙事目的")
        pid = cells[12]
        if not PROMPT_RE.match(pid):
            r.err(f"{path.name}:{lineno} 镜号 {sid} 提示词ID格式错误：{pid!r}")
        elif pid != "PT-" + sid:
            r.err(f"{path.name}:{lineno} 镜号 {sid} 的提示词ID应为 PT-{sid}，实际 {pid}")
    if not shots:
        r.err(f"{path.name} 未找到主分镜表或其中的 EP01-C001 行")
        return set()
    if doc_cap and shots:
        bad = [sid for sid, d in shots.items() if d > doc_cap + 1e-9]
        if bad:
            r.err(f"{path.name} 以下镜头时长超过 {doc_cap}s 上限：" + ", ".join(bad))
    if declared is not None and abs(declared - total) > 0.51:
        r.err(f"{path.name} 表头“本集分镜合计”={declared:g}s，但行合计={total:g}s，不一致")
    if target and total > target + max(1.0, 0.10 * target):
        r.warn(f"{path.name} 分镜合计 {total:g}s 超过目标 {target:g}s 的 110%，请核对是否需删/并镜")
    r.note(f"{path.name}：{len(shots)} 镜，合计 {total:g}s")
    return set(shots)


def field_value(block: str, label: str) -> str | None:
    # matches e.g. - **对应镜号：** EP01-C001
    m = re.search(r"^\s*-\s*\*\*" + re.escape(label) + r"：\*\*\s*(.*?)\s*$", block, flags=re.M)
    return m.group(1).strip() if m else None


def check_prompts_file(path: Path, text: str, shots: set[str] | None, r: Report) -> None:
    if has_placeholder(text):
        r.err(f"{path.name} 仍有占位符（待填/待补/TODO/TBD）")
    blocks = split_sections(text, r"^###\s+(PT-EP\d{2,}-C\d{3})\b.*$")
    if not blocks:
        r.err(f"{path.name} 至少需要一个 `### PT-EP01-C001` 提示块")
    seen: set[str] = set()
    required = ["对应镜号", "页面参数（提交前核对）", "参考分配", "首帧/关键帧提示词", "视频提示词", "保持与禁止", "白模/预演"]
    for pid, block in blocks:
        if pid in seen:
            r.err(f"{path.name} 重复提示块：{pid}")
        seen.add(pid)
        sid_expected = pid[3:]
        for label in required:
            val = field_value(block, label)
            if val is None:
                r.err(f"{path.name} {pid} 缺字段：{label}")
            elif label == "白模/预演":
                if not val:
                    r.err(f"{path.name} {pid} 白模/预演不能为空（不需要写“否”）")
            elif len(val) < 3:
                r.err(f"{path.name} {pid} 字段过短/为空：{label}")
        actual = field_value(block, "对应镜号")
        if actual and actual != sid_expected:
            r.err(f"{path.name} {pid} 对应镜号={actual!r}，应为 {sid_expected!r}")
    if shots is not None:
        seen_shots = {pid[3:] for pid in seen}
        missing = sorted(shots - seen_shots)
        extra = sorted(seen_shots - shots)
        if missing:
            r.err(f"{path.name} 缺少这些镜头的提示块：" + ", ".join(missing))
        if extra:
            r.err(f"{path.name} 多出分镜表没有的提示块：" + ", ".join(extra))
    r.note(f"{path.name}：{len(blocks)} 个提示块")


def check_previz_file(path: Path, text: str, shots: set[str] | None, r: Report) -> None:
    if has_placeholder(text):
        r.err(f"{path.name} 仍有占位符（待填/待补/TODO/TBD）")
    if "提交前提醒" not in text and "提交前" not in text:
        r.warn(f"{path.name} 未看到提交前提醒/费用与限制提示")
    for line in text.splitlines():
        if not line.strip().startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().split("|")[1:-1]]
        if cells and re.match(r"^EP\d{2,}-C\d{3}$", cells[0]):
            if shots is not None and cells[0] not in shots:
                r.err(f"{path.name} 预演表引用不存在的镜号：{cells[0]}")


def check_qa(text: str, mode: str, strict: bool, r: Report) -> None:
    if has_placeholder(text):
        r.err("06_qa/qa_report.md 仍有占位符（待填/待补/TODO/TBD）")
    if mode == "full":
        for h in ("剧本与导演逻辑", "资产与连续性", "分镜与 AI 可执行性", "平台配置与门禁", "放行结论"):
            if h not in text:
                r.err(f"06_qa/qa_report.md 缺区块：{h}")
    else:
        if "结论" not in text and "放行" not in text:
            r.err("审阅报告缺少结论/放行区块")
    if "总体结论" not in text:
        r.warn("06_qa/qa_report.md 未写“总体结论”")
    if "不可交付" in text and "总体结论：不可交付" in text:
        r.err("QA 总体结论为“不可交付”，请先修复阻断问题")
    pending = text.count("待检")
    if pending:
        msg = f"06_qa/qa_report.md 仍有 {pending} 处“待检”，请完成后更新状态"
        if strict:
            r.err(msg)
        else:
            r.warn(msg)
    needs_fix = text.count("需修改")
    if needs_fix:
        msg = f"06_qa/qa_report.md 出现 {needs_fix} 处“需修改”，定稿前应修复或标为后续可选"
        if strict:
            r.err(msg)
        else:
            r.warn(msg)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Validate 即梦短剧 Studio production package")
    ap.add_argument("package_dir", help="项目包目录，如 jimeng_project/my-drama")
    ap.add_argument("--mode", choices=sorted(VALID_MODES), default="full")
    ap.add_argument("--draft", action="store_true", help="允许分镜规划方式仍待确认（仅草案）")
    ap.add_argument("--strict", action="store_true", help="把需修改/待检等警告提升为错误")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    args = ap.parse_args(argv)
    base = Path(args.package_dir)
    r = Report()
    if not base.is_dir():
        print(f"ERROR: package directory not found: {base}", file=sys.stderr)
        return 2
    mode = args.mode

    brief_path = base / "00_brief.md"
    if mode in {"full", "script", "assets", "storyboard"}:
        data = parse_brief(brief_path, r)
        if mode in {"full", "script", "assets", "storyboard"}:
            check_brief(data, mode, args.draft, r)
    else:
        data = {}
    try:
        ep_count = int(data.get("episode_count")) if data.get("episode_count") else None
    except Exception:
        ep_count = None
    try:
        cap = int(data.get("planning_cap_seconds")) if data.get("planning_cap_seconds") else None
    except Exception:
        cap = None

    if mode in {"full", "script"}:
        check_story_bible(read_text(base / "01_story_bible.md", r), r)
        check_outline(read_text(base / "02_episode_outline.md", r), ep_count, r)
        scripts = sorted((base / "03_scripts").glob("EP*_script.md"))
        if not scripts:
            r.err("缺少 03_scripts/EPxx_script.md（至少一集）")
        for p in scripts:
            check_script_file(read_text(p, r), p, r)
        r.note(f"03_scripts：{len(scripts)} 个剧本文件")

    if mode in {"full", "assets"}:
        check_characters(read_text(base / "04_assets" / "characters.md", r), r)
        check_scenes_props(read_text(base / "04_assets" / "scenes_props.md", r), r)
        check_asset_prompts(read_text(base / "04_assets" / "asset_prompts.md", r), r)

    if mode in {"full", "storyboard"}:
        boards = sorted((base / "05_storyboards").glob("EP*_storyboard.md"))
        if not boards:
            r.err("缺少 05_storyboards/EPxx_storyboard.md（至少一集）")
        for b in boards:
            prefix = b.name[:-len("_storyboard.md")]
            text = read_text(b, r)
            shots = check_storyboard_file(b, text, cap, r)
            pt = base / "05_storyboards" / f"{prefix}_prompts.md"
            pv = base / "05_storyboards" / f"{prefix}_previz.md"
            if not pt.is_file():
                r.err(f"缺少配套提示词包：{pt}")
            else:
                check_prompts_file(pt, read_text(pt, r), shots, r)
            if not pv.is_file():
                r.err(f"缺少配套预演计划：{pv}")
            else:
                check_previz_file(pv, read_text(pv, r), shots, r)

    if mode in {"full", "review"}:
        qa = read_text(base / "06_qa" / "qa_report.md", r)
        if qa:
            check_qa(qa, mode, args.strict, r)

    if mode in {"script", "assets", "storyboard"}:
        # optional QA files: validate if present
        qa_path = base / "06_qa" / "qa_report.md"
        if qa_path.is_file():
            check_qa(read_text(qa_path, r), mode, args.strict, r)

    payload = {
        "package": str(base),
        "mode": mode,
        "ok": not r.errors,
        "errors": r.errors,
        "warnings": r.warnings,
        "info": r.info,
        "summary": {"errors": len(r.errors), "warnings": len(r.warnings), "notes": len(r.info)},
    }
    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        print(f"== validate_package: {base} | mode={mode} ==")
        for line in r.info:
            print("INFO  " + line)
        for line in r.warnings:
            print("WARN  " + line)
        for line in r.errors:
            print("ERROR " + line)
        print(f"-- summary: errors={len(r.errors)} warnings={len(r.warnings)} notes={len(r.info)} | {'PASS' if not r.errors else 'FAIL'}")
    return 0 if not r.errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
