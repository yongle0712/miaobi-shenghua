#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Local state-machine controller for jimeng-shortdrama-studio workflow.

It does NOT call an LLM or 即梦. It:
  * initializes a project from templates,
  * prints the exact prompt for the current node,
  * records human approvals/change requests,
  * enforces the 15s/30s planning gate,
  * validates artifacts with validate_package.py.

Usage:
  python3 workflow_ctl.py init <project_dir> --mode full
  python3 workflow_ctl.py status <project_dir>
  python3 workflow_ctl.py prompt <project_dir>
  python3 workflow_ctl.py complete <project_dir> [--note "..."]
  python3 workflow_ctl.py approve <project_dir> --gate G1 [--note "..."]
  python3 workflow_ctl.py approve <project_dir> --gate G5 --planning 15
  python3 workflow_ctl.py revise <project_dir> --note "..."
  python3 workflow_ctl.py validate <project_dir> [--strict] [--draft]
"""
from __future__ import annotations

import argparse
import json
import glob
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
WF_PATH = SKILL_DIR / "workflow" / "workflow.json"
STATE_NAME = ".workflow_state.json"
PLACEHOLDERS = ("待填", "待补", "TODO", "TBD")


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def load_wf() -> dict:
    return json.loads(WF_PATH.read_text(encoding="utf-8"))


def state_path(project: Path) -> Path:
    return project / STATE_NAME


def load_state(project: Path) -> dict:
    p = state_path(project)
    if not p.is_file():
        raise SystemExit(f"错误：{project} 尚未初始化工作流（缺 {STATE_NAME}）。先执行 init。")
    return json.loads(p.read_text(encoding="utf-8"))


def save_state(project: Path, state: dict) -> None:
    state["updated_at"] = now()
    p = state_path(project)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(p)


def record(state: dict, event: str, **kw) -> None:
    row = {"at": now(), "event": event}
    row.update({k: v for k, v in kw.items() if v is not None})
    state.setdefault("history", []).append(row)


def sequence(wf: dict, state: dict) -> list[str]:
    return wf["modes"][state["mode"]]


def current_node(wf: dict, state: dict) -> tuple[str, dict] | tuple[None, None]:
    seq = sequence(wf, state)
    idx = state.get("step_index", 0)
    if state.get("phase") == "done" or idx >= len(seq):
        return None, None
    nid = seq[idx]
    return nid, wf["nodes"][nid]


def matches_any(project: Path, patterns: list[str]) -> tuple[list[str], list[str]]:
    found: list[str] = []
    missing: list[str] = []
    for pat in patterns:
        hits = sorted(str(Path(p).relative_to(project)) for p in project.glob(pat) if Path(p).is_file())
        if hits:
            found.extend(hits)
        else:
            missing.append(pat)
    return found, missing


def copy_templates(project: Path, wf: dict, mode: str) -> list[str]:
    copied: list[str] = []
    for nid in wf["modes"][mode]:
        node = wf["nodes"][nid]
        for src_rel, dst_rel in node.get("template_copies", []):
            src = SKILL_DIR / src_rel
            dst = project / dst_rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            if not dst.exists():
                dst.write_bytes(src.read_bytes())
                copied.append(dst_rel)
    return copied


def cmd_init(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    mode = args.mode
    if mode not in wf["modes"]:
        raise SystemExit(f"错误：未知 mode {mode}")
    if state_path(project).exists():
        raise SystemExit(f"错误：{project} 已有 {STATE_NAME}；如需重新开始请先备份并移除状态文件。")
    project.mkdir(parents=True, exist_ok=True)
    copied = copy_templates(project, wf, mode)
    state = {
        "schema_version": wf["schema_version"],
        "workflow": wf["name"],
        "workflow_version": wf["version"],
        "mode": mode,
        "project_dir": str(project),
        "created_at": now(),
        "step_index": 0,
        "phase": "working",
        "gate": None,
        "planning_cap": None,
        "gates": {},
        "history": [],
    }
    record(state, "init", mode=mode, copied=copied)
    save_state(project, state)
    print(f"已初始化 {project} | mode={mode}")
    print("新建模板：" + ("、".join(copied) if copied else "无（已有文件保留）"))
    print("下一步：status 查看当前节点，prompt 获取本节点给助手的执行提示。")
    return 0


def cmd_status(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    state = load_state(project)
    nid, node = current_node(wf, state)
    seq = sequence(wf, state)
    payload: dict = {
        "project_dir": str(project),
        "workflow_version": wf["version"],
        "mode": state["mode"],
        "phase": state["phase"],
        "step": f"{min(state['step_index'] + 1, len(seq))}/{len(seq)}",
        "current_node": nid,
        "title": node.get("title") if node else "已完成",
        "waiting_gate": state.get("gate"),
        "planning_cap": state.get("planning_cap"),
        "gates": state.get("gates", {}),
    }
    if node and node["kind"] == "produce":
        found, missing = matches_any(project, node.get("outputs", []))
        payload["found_outputs"] = found
        payload["missing_outputs"] = missing
    if args.json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0
    print(f"项目：{project}")
    print(f"工作流：{wf['title']} v{wf['version']} | mode={state['mode']}")
    print(f"进度：{payload['step']} | phase={state['phase']}")
    if nid is None:
        print("当前：全部节点已完成 ✅")
        return 0
    print(f"当前节点：{nid}｜{node['title']}（{node['kind']}）")
    if state["phase"] == "waiting_gate":
        gate = state.get("gate", "?")
        g = wf["gates"].get(gate, {})
        print(f"等待人工门禁：{gate}｜{g.get('title', '')}")
        print("  approve 通过 / revise 打回修改；G5 需 --planning 15|30。")
        return 0
    if node["kind"] == "decision":
        print("这是人工决策节点：需要用户确认 15 或 30；用 approve --gate G5 --planning 15|30 记录。")
        return 0
    for x in payload.get("found_outputs", []):
        print(f"  已有：{x}")
    for x in payload.get("missing_outputs", []):
        print(f"  缺少：{x}")
    print("下一步：prompt 获取本节点执行提示；填好后 complete 提交给门禁。")
    return 0


def render_prompt(text: str, project: Path, state: dict) -> str:
    cap = state.get("planning_cap")
    return (text.replace("{{skill_dir}}", str(SKILL_DIR))
                .replace("{{project_dir}}", str(project))
                .replace("{{mode}}", str(state.get("mode", "")))
                .replace("{{planning_cap}}", str(cap if cap is not None else "未锁定")))


def cmd_prompt(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    state = load_state(project)
    nid, node = current_node(wf, state)
    if nid is None:
        print("全部节点已完成；可运行 validate --strict 做最终检查。")
        return 0
    if state["phase"] == "waiting_gate":
        print(f"当前等待人工门禁 {state.get('gate')}，不是执行节点。")
        print(f"通过：workflow_ctl.py approve {project} --gate {state.get('gate')} --note \"...\"")
        print(f"打回：workflow_ctl.py revise {project} --note \"修改意见\"")
        return 0
    prompt_path = SKILL_DIR / "workflow" / node["prompt"]
    print(render_prompt(prompt_path.read_text(encoding="utf-8"), project, state))
    if node["kind"] == "produce":
        print("\n--- 本节点期望输出（相对项目目录）---")
        for x in node.get("outputs", []):
            print("- " + x)
        print("完成后执行：workflow_ctl.py complete " + str(project))
    return 0


def check_placeholders(node_id: str, project: Path, node: dict) -> list[str]:
    errs: list[str] = []
    # Catch files that were copied by init and never edited at all.
    for src_rel, dst_rel in node.get("template_copies", []):
        src = SKILL_DIR / src_rel
        dst = project / dst_rel
        if src.is_file() and dst.is_file() and src.read_bytes() == dst.read_bytes():
            errs.append(f"{dst_rel} 仍与模板完全相同，尚未填写")
    found, missing = matches_any(project, node.get("outputs", []))
    if missing:
        errs.append("缺少输出：" + "、".join(missing))
    for rel in found:
        text = (project / rel).read_text(encoding="utf-8", errors="ignore")
        bad = [p for p in PLACEHOLDERS if p in text]
        if bad:
            errs.append(f"{rel} 仍有占位符：{', '.join(bad)}")
        if node_id in {"qa", "review"}:
            if "待检" in text:
                errs.append(f"{rel} 仍有“待检”，请完成质检状态")
            if "总体结论：不可交付" in text:
                errs.append(f"{rel} 总体结论为“不可交付”，应先回退修改")
    return errs


def run_validator(project: Path, mode: str, strict: bool, draft: bool) -> int:
    cmd = [sys.executable, str(SKILL_DIR / "scripts" / "validate_package.py"), str(project), "--mode", mode]
    if strict:
        cmd.append("--strict")
    if draft:
        cmd.append("--draft")
    return subprocess.call(cmd)


def cmd_complete(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    state = load_state(project)
    nid, node = current_node(wf, state)
    if nid is None:
        print("全部完成。")
        return 0
    if state["phase"] != "working":
        raise SystemExit(f"错误：当前 phase={state['phase']}，不能 complete；请先 approve 或 revise。")
    if node["kind"] != "produce":
        raise SystemExit("错误：当前是人工决策节点，使用 approve --gate G5 --planning 15|30。")
    errs = check_placeholders(nid, project, node)
    if errs:
        print("不能 complete，请先修复：")
        for e in errs:
            print(" - " + e)
        return 1
    if nid in {"qa", "review"}:
        # Final gate: run strict structural validation automatically.
        rc = run_validator(project, state["mode"], strict=True, draft=False)
        if rc != 0:
            print("结构校验未通过，不能完成 QA 节点。修复上面 ERROR 后重试。")
            return rc
    record(state, "complete", node=nid, note=args.note)
    gate = node.get("gate_after")
    if gate:
        state["phase"] = "waiting_gate"
        state["gate"] = gate
        state.setdefault("gates", {})[gate] = "pending"
        print(f"{nid} 已提交；进入人工门禁 {gate}｜{wf['gates'].get(gate, {}).get('title', '')}")
        print(f"通过：approve {project} --gate {gate} --note \"确认意见\"")
        print(f"打回：revise {project} --note \"修改意见\"")
    else:
        state["step_index"] += 1
        record(state, "advance", node=nid)
        print(f"{nid} 已完成，自动进入下一步。")
    save_state(project, state)
    return 0


def update_brief_planning(project: Path, cap: int) -> None:
    p = project / "00_brief.md"
    if not p.is_file():
        raise SystemExit("错误：缺 00_brief.md，无法写入规划方式。")
    text = p.read_text(encoding="utf-8")
    text2, n1 = re.subn(r"(?m)^planning_cap_seconds:\s*.*$", f"planning_cap_seconds: {cap}", text)
    text2, n2 = re.subn(r"(?m)^planning_status:\s*.*$", "planning_status: 已确认", text2)
    if n1 != 1 or n2 != 1:
        raise SystemExit("错误：00_brief.md 找不到 planning_cap_seconds / planning_status 键值行，无法安全写入。")
    p.write_text(text2, encoding="utf-8")


def cmd_approve(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    state = load_state(project)
    nid, node = current_node(wf, state)
    if nid is None:
        print("全部完成，无可批准门禁。")
        return 0

    # Normal gate after a produced node
    if state["phase"] == "waiting_gate":
        gate = state.get("gate")
        if args.gate and args.gate != gate:
            raise SystemExit(f"错误：当前等待 {gate}，不是 {args.gate}")
        state.setdefault("gates", {})[gate] = "approved"
        record(state, "approve", node=nid, gate=gate, note=args.note)
        state["gate"] = None
        state["phase"] = "working"
        state["step_index"] += 1
        if state["step_index"] >= len(sequence(wf, state)):
            state["phase"] = "done"
            record(state, "done")
            print("最终门禁通过：工作流完成 ✅")
        else:
            nxt = sequence(wf, state)[state["step_index"]]
            print(f"{gate} 已通过；下一步：{nxt}｜{wf['nodes'][nxt]['title']}")
        save_state(project, state)
        return 0

    # Planning decision node: human selects 15 or 30
    if node["kind"] == "decision":
        node_gate = node.get("gate", "G5")
        if args.gate and args.gate != node_gate:
            raise SystemExit(f"错误：当前是 {node_gate}，不是 {args.gate}")
        if args.planning not in (15, 30):
            raise SystemExit("错误：planning_gate 必须显式传 --planning 15 或 --planning 30（用户确认，选定后不可改）。")
        if state.get("planning_cap") not in (None, args.planning):
            raise SystemExit("错误：规划方式已经选择过，不能更改。")
        update_brief_planning(project, args.planning)
        state["planning_cap"] = args.planning
        state.setdefault("gates", {})[node_gate] = "approved"
        record(state, "planning_selected", node=nid, gate=node_gate, planning=args.planning, note=args.note)
        state["step_index"] += 1
        state["phase"] = "working"
        nxt = sequence(wf, state)[state["step_index"]]
        print(f"{node_gate} 已确认：{args.planning}s 上限/片段，并已写入 00_brief.md。")
        print(f"下一步：{nxt}｜{wf['nodes'][nxt]['title']}")
        save_state(project, state)
        return 0

    raise SystemExit("错误：当前不在等待门禁，也没有 planning_gate。")


def cmd_revise(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    state = load_state(project)
    if state["phase"] != "waiting_gate":
        raise SystemExit("错误：只有等待人工门禁时才能 revise。")
    gate = state.get("gate")
    record(state, "revise", gate=gate, note=args.note)
    state.setdefault("gates", {})[gate] = "changes_requested"
    state["gate"] = None
    state["phase"] = "working"
    save_state(project, state)
    print(f"{gate} 已打回。请按修改意见修订当前节点产物，再 complete 重新提交。")
    return 0


def cmd_validate(args: argparse.Namespace, wf: dict) -> int:
    project = Path(args.project_dir).expanduser().resolve()
    state = load_state(project)
    return run_validator(project, state["mode"], args.strict, args.draft)


def main(argv: list[str] | None = None) -> int:
    wf = load_wf()
    ap = argparse.ArgumentParser(description="即梦短剧工作室 · 本地工作流状态机")
    sub = ap.add_subparsers(dest="command", required=True)

    p = sub.add_parser("init", help="初始化项目并拷贝模板")
    p.add_argument("project_dir")
    p.add_argument("--mode", choices=sorted(wf["modes"].keys()), default=wf.get("default_mode", "full"))
    p.set_defaults(func=cmd_init)

    p = sub.add_parser("status", help="显示当前节点、门禁与缺失输出")
    p.add_argument("project_dir")
    p.add_argument("--json", action="store_true")
    p.set_defaults(func=cmd_status)

    p = sub.add_parser("prompt", help="打印当前节点可交给助手的执行提示")
    p.add_argument("project_dir")
    p.set_defaults(func=cmd_prompt)

    p = sub.add_parser("complete", help="提交当前生产节点的产物")
    p.add_argument("project_dir")
    p.add_argument("--note", default="")
    p.set_defaults(func=cmd_complete)

    p = sub.add_parser("approve", help="通过当前人工门禁；G5 需 --planning 15|30")
    p.add_argument("project_dir")
    p.add_argument("--gate", default=None)
    p.add_argument("--planning", type=int, choices=[15, 30], default=None)
    p.add_argument("--note", default="")
    p.set_defaults(func=cmd_approve)

    p = sub.add_parser("revise", help="把当前门禁打回修改")
    p.add_argument("project_dir")
    p.add_argument("--note", default="")
    p.set_defaults(func=cmd_revise)

    p = sub.add_parser("validate", help="运行结构/一致性校验")
    p.add_argument("project_dir")
    p.add_argument("--strict", action="store_true")
    p.add_argument("--draft", action="store_true")
    p.set_defaults(func=cmd_validate)

    args = ap.parse_args(argv)
    try:
        return int(args.func(args, wf))
    except SystemExit as e:
        # keep argparse-like message and exit code
        raise


if __name__ == "__main__":
    raise SystemExit(main())
