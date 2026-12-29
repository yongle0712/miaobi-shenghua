# jimeng-shortdrama-studio

**即梦短剧工作室 · 剧本—资产—分镜设计助手 v1.1.0（附可执行工作流）**

面向即梦短剧工作室（`https://jimeng.jianying.com/ai-tool/novel`）的前半段制作：把一句创意、大纲、小说或剧本整理成一份可复制到页面的短剧制作包。

> **定位：** 创作/审核助手。只产出内容与提示词，不操作浏览器、不代登录、不上传、不提交生成、不发布、不承诺价格或模型效果。  
> **范围：** 剧本 + 资产 + 分镜设计。视频生成、配音配乐、多轨剪辑、发布、出海翻译、重制转绘、3D 导演台实操不在本版内。

## 这个技能解决什么

1. 即梦 `/ai-tool/novel` 实际是「短剧工作室 / 短剧 Agent」，不是长篇小说页；需按短剧的生产节奏组织内容。
2. 页面存在多个**不可逆/成本/批量覆盖**门禁：15s/30s 分镜规划选定后不可改、旁白改写计费并改正文、角色/场景设定图全剧复用、全局风格/比例会覆盖节点、生成按量计费。
3. 分镜和提示词必须建立在统一的角色/场景/道具资产上，而不是每镜重新描述导致漂移。
4. 页面模型、价格、积分、免费活动、模板目录均为动态信息，助手不能假装知道实时值或已执行操作。

## 安装

把整个 `jimeng-shortdrama-studio/` 目录放到你的 DSH 技能目录，例如：

```bash
cp -R jimeng-shortdrama-studio ~/.dsh/skills/
```

（以你本机实际技能目录为准；不要覆盖已有的 `director-storyboard` / `tapnow-storyboard`。）

## 目录

```text
jimeng-shortdrama-studio/
├─ SKILL.md                          # 主流程、硬原则、门禁、交付契约
├─ README.md
├─ CHANGELOG.md
├─ references/
│  ├─ 01-evidence-and-scope.md       # 页面事实、证据分级、边界
│  ├─ 02-platform-rules.md           # 提交前必须遵守/提醒的页面规则
│  ├─ 03-workflow-and-gates.md       # 流程、确认点、返工路线
│  ├─ 04-script-craft.md             # 故事设定/大纲/正文/剧本医生
│  ├─ 05-asset-design.md             # 角色/场景/道具卡与生图提示
│  ├─ 06-storyboard-design.md        # 15s/30s 规划、分镜表、逐镜提示
│  └─ 07-qa-checklist.md             # 三轮质检与放行
├─ templates/
│  ├─ 00_brief.md
│  ├─ 01_story_bible.md
│  ├─ 02_episode_outline.md
│  ├─ EP01_script.md
│  ├─ characters.md
│  ├─ scenes_props.md
│  ├─ asset_prompts.md
│  ├─ EP01_storyboard.md
│  ├─ EP01_prompts.md
│  ├─ EP01_previz.md
│  └─ qa_report.md
├─ scripts/
│  ├─ validate_package.py            # 项目包结构/一致性校验（不评创作质量）
│  └─ workflow_ctl.py                # 本地工作流状态机：提示/提交/人工门禁/15s或30s锁定
├─ workflow/
│  ├─ WORKFLOW.md                    # 可执行工作流说明、Mermaid 图、操作示例
│  ├─ workflow.json                  # 节点/模式/门禁/输出契约的机器可读定义
│  └─ prompts/                       # 9 个节点执行提示（可直接交给任意助手）
└─ examples/
   └─ rainy-night-call/               # 已通过 --mode full --strict 的最小完整样例
```

## 作为工作流运行

DSH 0.4.0-rc.1 已移除内置 `workflow` / `ralph` 工具；本包使用**独立可移植工作流**，不依赖它，也不调用网站或模型：

```bash
cd jimeng-shortdrama-studio
python3 scripts/workflow_ctl.py init ~/jimeng_project/my-drama --mode full
python3 scripts/workflow_ctl.py status ~/jimeng_project/my-drama
python3 scripts/workflow_ctl.py prompt ~/jimeng_project/my-drama   # 把输出发给助手
# 助手写完本阶段文件后：
python3 scripts/workflow_ctl.py complete ~/jimeng_project/my-drama --note "本阶段完成"
python3 scripts/workflow_ctl.py approve ~/jimeng_project/my-drama --gate G1 --note "通过"
# 打回：... revise <项目> --note "修改意见"
# 不可逆规划门：... approve <项目> --gate G5 --planning 15
```

它负责：

- 按模式 `full / script / assets / storyboard / review` 选择节点序列；
- `prompt` 输出当前节点给助手的执行提示（带 skill/项目绝对路径、必读文件、输出契约）；
- `complete` 检查输出文件/占位符；QA 节点自动跑严格结构校验；
- `approve` / `revise` 管理人工作业门；
- **G5 `--planning 15|30`** 才会写入 `00_brief.md` 并把 `planning_status` 置为已确认；G5 不能 `complete`，只能人工选择；
- `.workflow_state.json` 保存节点进度、门禁、规划方式、完整历史，不改用户原始素材。

详见 [workflow/WORKFLOW.md](workflow/WORKFLOW.md)。

## 推荐用法

### 1）从创意做完整前半段

> 用 `jimeng-shortdrama-studio` 把一个创意做成即梦短剧制作包：2集竖屏、都市冷调写实，先出故事设定和大纲，确认后写剧本，再做角色/场景资产和分镜。

默认在以下节点停下等你确认：

- `G1` 故事设定与核心卖点；
- `G2` 分集大纲；
- `G3` 剧本正文；
- `G4` 资产锚点；
- `G5` 15s/30s 规划方式；
- `G5B` 分镜表、逐镜提示词与预演建议；
- `G6` 最终质检与放行。

如你说“整套直接做/不用逐步确认”，助手可以连续输出，但仍会标出草案假设和未确认的不可逆点，不会假装你已经在页面选定。

### 2）已有剧本，只做剧本医生

> 用 `jimeng-shortdrama-studio` 审这个剧本：先别改原文，按大结构→分集钩子→人物动机→台词可拍性给我问题清单和最小改法。

### 3）已有剧本，只做资产

> 用 `jimeng-shortdrama-studio` 从这份剧本提取全部角色、场景、重要道具，输出资产卡和生图提示词。

### 4）已有剧本和资产，只做分镜

> 用 `jimeng-shortdrama-studio` 把 EP01 拆成分镜；确认用 **15s 上限/片段**（或 30s），每个镜头给逐镜视频提示词和白模预演建议。

## 产物目录

```text
jimeng_project/<project-slug>/
├─ 00_brief.md
├─ 01_story_bible.md
├─ 02_episode_outline.md
├─ 03_scripts/EP01_script.md ...
├─ 04_assets/characters.md
├─ 04_assets/scenes_props.md
├─ 04_assets/asset_prompts.md
├─ 05_storyboards/EP01_storyboard.md
├─ 05_storyboards/EP01_prompts.md
├─ 05_storyboards/EP01_previz.md
└─ 06_qa/qa_report.md
```

## 校验

```bash
python3 scripts/validate_package.py <项目目录> --mode full
python3 scripts/validate_package.py <项目目录> --mode script
python3 scripts/validate_package.py <项目目录> --mode assets
python3 scripts/validate_package.py <项目目录> --mode storyboard
python3 scripts/validate_package.py <项目目录> --mode review
# 可先跑自带样例
python3 scripts/validate_package.py examples/rainy-night-call --mode full --strict
```

常用选项：

- `--strict`：把“待检/需修改”等 QA 警告提升为错误（定稿前用）。
- `--draft`：只用于草案；允许分镜阶段 `planning_status: 待确认`，但会保留警告。
- `--json`：输出机器可读 JSON。

校验内容：必需文件/区块、占位符、角色/场景/资产提示卡、分镜表列数/镜号、每镜时长是否超 15/30s、表头合计是否等于逐镜合计、分镜与提示词是否一一对应、提示字段是否非空、QA 状态。  
**注意：** 结构通过不代表创作质量通过；人工审阅仍按 `references/07-qa-checklist.md` 走三轮。

## 事实依据与限制

- 依据快照：2026-12-28 PST 访客态页面、5 个公开只读 canvas-share 及页面公开加载的前端文案。
- 访客态真实可见的标 A；前端文案标 B；登录后未验证项标 C；本技能建议标 D。
- 未登录、未生成、未消耗积分、未发布；对真实模型效果/价格/登录后 UI 不做保证。
- “你已提供可用账号/会话”只表示后续如做浏览器版可实测；当前 v1.1.0 是创作/审核助手 + 本地工作流状态机，不需要也不使用任何账号或会话。
