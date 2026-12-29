# 即梦短剧工作室 · 可执行工作流（v1.1.0）

> **重要：** DeepSeek Harness 0.4.0-rc.1 已移除内置 `workflow` / `ralph` 工具；本工作流不依赖旧工具，而是由 **`workflow.json`（DAG/门禁定义）+ `prompts/`（每节点执行提示）+ `scripts/workflow_ctl.py`（本地状态机）** 组成，可独立运行或接任意 LLM/Agent 执行器。
>
> 本工作流是创作/审核助手：**不操作即梦网页、不登录、不上传、不生成视频、不发布、不报价、不消耗积分。**

## 1. 流程图

```mermaid
flowchart TD
    S0["S0 立项 Brief<br/>00_brief.md"] --> G1N["G1 故事设定<br/>01_story_bible.md"]
    G1N --> G1{"G1 人工确认"}
    G1 -->|通过| G2N["G2 分集大纲<br/>02_episode_outline.md"]
    G1 -->|打回| G1N
    G2N --> G2{"G2 人工确认"}
    G2 -->|通过| G3N["G3 剧本正文<br/>03_scripts/EPxx_script.md"]
    G2 -->|打回| G2N
    G3N --> G3{"G3 人工确认"}
    G3 -->|通过| G4N["G4 全剧资产<br/>04_assets/*.md"]
    G3 -->|打回| G3N
    G4N --> G4{"G4 人工确认"}
    G4 -->|通过| G5{"G5 锁定 15s / 30s<br/>选定后不可改"}
    G4 -->|打回| G4N
    G5 -->|15 或 30| G5N["G5 分镜 + 逐镜提示 + 预演计划<br/>05_storyboards/EPxx_*.md"]
    G5N --> G5B{"G5B 人工确认分镜"}
    G5B -->|通过| G6N["G6 三轮质检<br/>06_qa/qa_report.md"]
    G5B -->|打回| G5N
    G6N --> G6{"G6 最终放行"}
    G6 -->|通过| DONE["完成交付"]
    G6 -->|打回| G6N
```

**模式裁剪：**

| mode | 节点序列 |
|---|---|
| `full` | brief → story_bible(G1) → outline(G2) → script(G3) → assets(G4) → planning_gate(G5) → storyboard(G5B) → qa(G6) |
| `script` | brief → story_bible(G1) → outline(G2) → script(G3) → qa(G6) |
| `assets` | brief → assets(G4) → qa(G6) |
| `storyboard` | brief → planning_gate(G5) → storyboard(G5B) → qa(G6) |
| `review` | review(G6)（对已有材料只审阅，不改原文件） |

## 2. 工作流节点定义

| 节点 id | 类型 | 输出 | 门禁 | 执行提示 |
|---|---|---|---|---|
| `brief` | produce | `00_brief.md` | — | `prompts/01_brief.md` |
| `story_bible` | produce | `01_story_bible.md` | G1 | `prompts/02_story_bible.md` |
| `outline` | produce | `02_episode_outline.md` | G2 | `prompts/03_outline.md` |
| `script` | produce | `03_scripts/EPxx_script.md` | G3 | `prompts/04_script.md` |
| `assets` | produce | `04_assets/characters.md`、`scenes_props.md`、`asset_prompts.md` | G4 | `prompts/05_assets.md` |
| `planning_gate` | decision | 写回 `00_brief.md` 的规划方式/状态 | G5 | `prompts/06_planning_gate.md` |
| `storyboard` | produce | `05_storyboards/EPxx_storyboard.md`、`EPxx_prompts.md`、`EPxx_previz.md` | G5B | `prompts/07_storyboard.md` |
| `qa` | produce | `06_qa/qa_report.md` | G6 | `prompts/08_qa.md` |
| `review` | produce | `06_qa/qa_report.md` | G6 | `prompts/09_review.md` |

完整机器可读定义在 `workflow.json`。

## 3. 快速开始

所有命令在技能目录或任意路径都可执行，下面用 `<skill>` 表示本技能目录：

```bash
cd <skill>
python3 scripts/workflow_ctl.py init ~/jimeng_project/my-drama --mode full
python3 scripts/workflow_ctl.py status ~/jimeng_project/my-drama
python3 scripts/workflow_ctl.py prompt ~/jimeng_project/my-drama
```

`init` 会：

- 创建 `00_brief.md / 01_story_bible.md / 02_episode_outline.md / 03_scripts/… / 04_assets/… / 05_storyboards/… / 06_qa/…` 所需目录；
- 从 `templates/` **只复制缺失文件**，不覆盖已有稿件；
- 写入 `.workflow_state.json` 记录模式、当前节点、门禁、历史；不改动用户原始素材。

## 4. 一个节点的标准循环

### ① 取提示

```bash
python3 scripts/workflow_ctl.py prompt ~/jimeng_project/my-drama
```

把输出交给你的 AI/Agent（或按提示自己执行）。每个提示已写清：

- 必读哪些 references/templates；
- 当前节点要产出哪些文件；
- 必做/禁止事项；
- 完成后停在哪一个确认点。

### ② 助手执行并写产物

例如当前节点 `story_bible`，助手写 `01_story_bible.md`，不得跳去写大纲/正文。

### ③ 提交节点

```bash
python3 scripts/workflow_ctl.py complete ~/jimeng_project/my-drama --note "故事设定初稿"
```

- 检查该节点输出文件是否存在、不是空文件、无 `待填/TODO/TBD` 等占位符。
- 有门禁的节点提交后进入 `waiting_gate`，**不会自动通过**。
- `qa` / `review` 提交时会自动跑 `validate_package.py --strict`，不通过则不能结束。

### ④ 人工门禁

**通过：**

```bash
python3 scripts/workflow_ctl.py approve ~/jimeng_project/my-drama --gate G1 --note "确认故事设定"
```

**打回修改：**

```bash
python3 scripts/workflow_ctl.py revise ~/jimeng_project/my-drama --note "第2集钩子重复，先重写该集尾钩"
```

打回后回到同一节点，按修改意见修订并重新 `complete`；历史记录保存在 `.workflow_state.json`。

## 5. 规划方式 G5：唯一不可逆决策的实现

当流程到达 `planning_gate`（`status` 显示 `decision`）：

1. `prompt` 会打印 15s vs 30s 的对比和页面规则；
2. 用户必须明确回答 `15` 或 `30`；
3. 记录选择并继续：

```bash
python3 scripts/workflow_ctl.py approve ~/jimeng_project/my-drama --gate G5 --planning 15 --note "用户确认15秒"
# 或 --planning 30
```

控制台会：

- 把 `00_brief.md` 的 `planning_cap_seconds` 写为 `15` 或 `30`；
- 把 `planning_status` 写为 `已确认`；
- 在状态文件中记录 `planning_cap` 和历史；
- 才允许进入 `storyboard`。

约束：

- `planning_gate` 不能 `complete`，只能由 `approve --planning 15|30` 通过。
- 已记录选择后不能在本工作流里更改；要改只能用户明确重新开始一个新项目（不要手改状态绕过）。
- 15/30 是规划上限，不是模型保证；提交即梦前仍按当前模型核对最短/最长时长与参考限制。

## 6. 状态与查询

```bash
python3 scripts/workflow_ctl.py status <project_dir>
python3 scripts/workflow_ctl.py status <project_dir> --json
```

状态字段：

- `phase`：`working`（执行节点）/ `waiting_gate`（等人工门禁）/ `done`（全部完成）
- `step_index`：在模式序列中的位置
- `gate`：当前等待的门禁
- `planning_cap`：已确认的 15/30（未确认时为 `null`）
- `gates`：每个门禁的 `approved / pending / changes_requested`
- `history`：init / complete / approve / revise / planning_selected / done 全记录

`.workflow_state.json` 是流程状态，不要手改；内容改动应通过助手和命令。用户原稿/产物与状态分离。

## 7. 校验

随时运行：

```bash
python3 scripts/workflow_ctl.py validate ~/jimeng_project/my-drama --strict
```

`qa/review` 节点 `complete` 会自动运行一次严格结构校验。校验只检查结构、占位符、时长上限、提示词对应与 QA 状态，不替代人工创作审阅。

## 8. 与外部 Agent/LLM 对接

本包故意不绑定某个模型或 CLI：

- `prompt` 输出是纯 Markdown，可直接发给你常用的 Agent。
- Agent 按提示写入项目文件。
- 你（或上层编排器）调用 `complete`、`approve`、`revise` 推进状态。
- 如需接入 Dify / Coze / n8n / 自研 Agent，可把 `workflow.json` 的节点、门禁、输出路径映射过去；`prompts/` 可直接作为节点提示词。

> 本工作流不会自动调用模型、不会上传产物到即梦、不会执行任何付费动作；它只管理文件和人工确认门。
