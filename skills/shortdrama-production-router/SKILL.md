---
name: shortdrama-production-router
version: 1.0.1
author: 滑板大叔（lincer&麟柯）
description: 短剧生产统一路由入口。根据目标平台（即梦 / TapNow / 通用 / 两者都要）与当前阶段，选择 jimeng-shortdrama-studio、tapnow-director-storyboard、director-storyboard 或 tapnow-storyboard 中的正确技能，并固定 C/L/P 资产 ID 桥接、分平台模型策略、15s/30s 门禁与交付顺序。只做路由与交接，不重复生成子技能内容，不修改任何子技能。
whenToUse: 当用户做短剧 / AI 漫剧 / 动态漫项目，但没有明确指定用哪个技能；或同时安装了即梦与 TapNow 两套技能，需要决定先后顺序、资产交接和“保留哪一个”的时候使用。
---

# 短剧生产统一路由入口（shortdrama-production-router）

> **定位：调度器，不是内容生成器。**
> 本技能只负责：判断平台 → 选择子技能 → 规定交接顺序 → 说明资产 ID 桥接 → 检查门禁。
> 具体故事、大纲、剧本、资产、分镜、提示词，全部交给被选中的子技能执行；本技能不重复生成，也不修改子技能。

## 0. 已确认的总分工（用户 2026-12-28 决定）

| 决定 | 内容 |
|---|---|
| Q1 | **即梦技能负责：故事 / 大纲 / 剧本 / 资产 / 初版分镜**；**TapNow 技能只做 TapNow 风格分镜包** |
| Q2 | 各自保留资产体系，**C/L/P ID 作为共同桥接**，不重新编号 |
| Q3 | **分平台保留模型策略**：TapNow 按现有图片层/视频层选择；即梦按即梦页面当前模型列表实时确认，不硬编码 |
| Q4 | **15s/30s 规划门只在 `jimeng-shortdrama-studio` 使用**；TapNow 继续“场景文字卡 + 3–5s 镜头包” |
| Q5 | **统一路由入口由本技能承担**，由平台决定调用哪个子技能 |
| Q6 | 既有 `director-storyboard`、`tapnow-storyboard` 继续保留 |
| Q7 | TapNow 项目优先使用 `tapnow-director-storyboard`；`tapnow-storyboard` 作为旧版 TapNow 流程保留 |
| Q8 | 网页工作台只服务 TapNow；即梦继续走 CLI / 技能，不接网页 |

## 1. 先判平台，再判阶段

### 1.1 平台识别

```
用户请求
  ├─ 明确“即梦 / jimeng / /ai-tool/novel / 即梦短剧工作室” ────────► Route J：jimeng-shortdrama-studio
  ├─ 明确“TapNow / tapnow.tv / Element / 九宫格 / 场景文字卡” ────► Route T：tapnow-director-storyboard
  ├─ 明确“两个都要 / 即梦做完再转 TapNow / 即梦→TapNow” ────────► Route J→T：先 jimeng，再 tapnow-director
  ├─ 只说“做个短剧分镜 / 导演分镜”，未提平台 ───────────────────► 先问一个关键问题：
  │                                                                 “目标平台是即梦、TapNow，还是只要通用导演分镜？”
  └─ 明确“只要导演分析/镜头语言/通用分镜方法” ──────────────────► Route D：director-storyboard（方法库）
```

若用户说“只做剧本 / 只做资产 / 只做初版分镜”，默认 **Route J**，用 `jimeng-shortdrama-studio` 的 `script` / `assets` / `storyboard` / `review` 模式；除非用户明确说目标是 TapNow 风格包，则改用 TapNow 下游。

### 1.2 路由结论必须写在回复开头

格式：

```
ROUTE: J / T / J→T / D / LEGACY
加载技能: <skill-name>
当前阶段: <阶段>
```

例如：

```
ROUTE: J→T
加载技能: jimeng-shortdrama-studio → tapnow-director-storyboard
当前阶段: 即梦上游（故事/资产/初版分镜）→ TapNow 风格包
```

## 2. 各子技能的职责边界

| 子技能 | 负责 | 不负责 | 何时用 |
|---|---|---|---|
| `jimeng-shortdrama-studio` | 故事设定、分集大纲、剧本正文/剧本医生、角色/场景/道具资产卡、资产生图提示、**15s/30s 初版分镜**、白模预演建议、即梦 QA | 即梦页面实时模型/价格承诺；TapNow 风格 8 件套；网页操作 | 即梦全链；即梦 `script/assets/storyboard/review`；**作为任何项目的故事/大纲/剧本/资产上游**（用户需要时） |
| `tapnow-director-storyboard` | **TapNow 风格分镜包**：场景文字卡 → 导演分析、空间调度、分镜表、Seedream/ChatGPT 图片提示词、Seedance/ChatGPT 视频提示词、首尾帧、连续性、三轮 QA | 故事/大纲/剧本创作；15s/30s 规划门；即梦平台参数 | TapNow 目标；已有上游素材后做 TapNow 分镜包 |
| `director-storyboard` | 通用导演分析、视觉风格、空间调度、镜头语言、表演、提示词架构、首尾帧、连续性、QA 方法 | 平台执行/平台模型参数/故事创作 | 用户只要通用导演分镜方法；作为方法库参考，不做平台主路由 |
| `tapnow-storyboard` | 旧版 TapNow 流程：角色原型、Element、九宫格、Seedream/Seedance 单镜图/视频提示词、音色、字幕 | 故事/剧本创作；即梦平台 | **仅当用户明确要求旧版 TapNow 流程**或复用既有 Element/九宫格资产时；否则优先 `tapnow-director-storyboard` |

> `tapnow-storyboard` 与 `tapnow-director-storyboard` 在资产/分镜/提示词上大量重叠；默认以 `tapnow-director-storyboard` 为主，`tapnow-storyboard` 作为 legacy fallback，**不会自动双跑**。

## 3. 统一交付顺序（Route J→T）

当用户要“即梦做上游，再出 TapNow 风格包”：

1. **J 上游**：`jimeng-shortdrama-studio`
   - `00_brief` → `01_story_bible` → `02_episode_outline` → `03_scripts/`；
   - 若项目需要分镜：`04_assets/`（C/L/P 资产卡 + 生图提示卡）→ `05_storyboards/` 初版分镜（按即梦 15s/30s 门禁）→ `06_qa/`；
   - 以即梦用户当前页面模型列表为准，不硬编码模型/价格。
2. **资产交接**：保留 C/L/P ID；不新建同名角色/场景/道具的新 ID。
3. **T 下游**：`tapnow-director-storyboard`
   - 输入：jimeng 的资产卡、初版分镜、剧本/台词；
   - 执行：STEP 0 分平台模型选择 → 场景文字卡 → 场景分镜包 8 件套；
   - TapNow 使用 3–5s 单镜包，**不把即梦 15s/30s 规划门带进来**；只把它作为上游初版分镜参考。
4. **终检**：TapNow 三轮 QA；如需回查原故事线，引用 jimeng 的 `01/02/03` 文件。

> 若用户目标只是即梦：在 J 的 G5/6 结束，**不自动进入 T**。
> 若用户目标只是 TapNow 且已有完整剧本/资产/初版分镜：直接从 T 开始，不重跑 J。

## 4. C/L/P 资产 ID 桥接

原则：**同一物体不换编号。**

| jimeng 写法 | TapNow 写法 | 规则 |
|---|---|---|
| `C001` | `C001` | 角色基础 ID 保留 |
| `C001-A`（日常） | `C001_基础` / `C001_日常` | 状态版本映射，保留 `C001` |
| `C001-B`（雨夜/战损） | `C001_雨夜` / `C001_战损` | 同上；状态变化 = 新版本图，不是新角色 |
| `L001` / `L001-V1` | `L001` 场景文字卡 | 场景 ID 保留；`V1/V2` 记录为视角/空间版本说明 |
| `P001` / `P001-A` | `P001` / `P001_状态` | 道具 ID 保留；状态变化写版本 |
| `EP01-C001`（初版镜号） | `EP01-S01-C001` 起（1 个初版镜可拆成多个 TapNow 镜） | 保留原镜号到 `source_shot_id`/备注；按场次归属映射，不重排原叙事；无独立初版镜的剧本节拍标 `source_note`，不得伪装原初版镜 |

详细交接表见 `references/handoff-contract.md`。

## 5. 模型策略（分平台，不混用）

### TapNow 路线
进入 `tapnow-director-storyboard` STEP 0 时必须**分两次问**：

- 图片层（单选）：A. Seedream 5.5 / B. ChatGPT 6.3 Astra
- 视频层（单选）：A. Seedance 2.0 / B. ChatGPT 6.3 Astra

未选层默认补：图片 Seedream 5.5 / 视频 Seedance 2.0；用户说“你定”才可用默认。

### 即梦路线
使用 `jimeng-shortdrama-studio` 规则：
- 模型、价格、积分、免费活动**不硬编码、不报价、不承诺**；
- 必须由用户从即梦页面当前模型列表确认；
- 15s/30s 规划方式在 G5 由用户明确选择；选定后不可改（页面规则）。

## 6. 门禁与校验

| 阶段 | 技能 | 门禁 / 校验 |
|---|---|---|
| 故事/大纲/剧本/资产/初版分镜 | jimeng | G0–G6；`workflow_ctl.py`；`validate_package.py`；**G5 15/30** |
| TapNow 风格分镜包 | tapnow-director | 场景文字卡定稿 → 场景包；`validate_scene_packet.py`；三轮 QA |
| 通用导演分镜 | director-storyboard | 提示词包字段校验；三轮 QA |
| 旧版 TapNow | tapnow-storyboard | 按其原流程；只在明确要求时用 |

**不要**把 jimeng 的 `15/30` 强行套到 TapNow 场景包；**不要**把 TapNow 的 Seedream/Seedance/ChatGPT 模型选择门套到即梦页面。

## 7. 回复与暂停规则

1. 先输出 `ROUTE:`、加载技能、当前阶段。
2. 平台不明确时，只问一个问题：“目标平台是即梦、TapNow，还是两者都要？”
3. 用户没给足阶段信息时，按下面默认：
   - 只给创意/小说/剧本：Route J（先故事/剧本；需要时到资产/初版分镜）。
   - 已给完整剧本+资产+要 TapNow 包：Route T。
   - 说“整套都要”：Route J→T。
4. 一旦发现需要改子技能/资产命名/交付契约，不在路由层偷偷改；提出选项让用户确认。
5. 本技能只写路由/交接/校验说明，不重复产生产出；不修改任何子技能文件。

## 8. 常用一句话启动

- 即梦全链：`用 shortdrama-production-router 做即梦短剧：故事→大纲→剧本→资产→15s/30s 初版分镜。`
- TapNow 下游：`用 shortdrama-production-router 把已有 jimeng 资产与初版分镜转成 TapNow 风格场景分镜包。`
- 两个都要：`用 shortdrama-production-router 先做即梦上游，再出 TapNow 风格分镜包。`
- 通用导演分镜：`用 shortdrama-production-router 走通用导演分镜（不绑定平台）。`
- 旧版 TapNow：`用 shortdrama-production-router 走 tapnow-storyboard 旧版流程。`
