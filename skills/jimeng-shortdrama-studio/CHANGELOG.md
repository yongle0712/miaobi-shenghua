# Changelog

## v1.1.0（2026-12-28）

- 新增：**可执行工作流**（`workflow/workflow.json` + `workflow/WORKFLOW.md` + `workflow/prompts/` 9 个节点提示 + `scripts/workflow_ctl.py`）。
- 工作流状态机：`init / status / prompt / complete / approve / revise / validate`；支持 `full / script / assets / storyboard / review` 五种模式。
- 人工门禁：G1 故事设定 → G2 大纲 → G3 正文 → G4 资产 → G5 规划方式（15s/30s 不可逆，只能 `approve --planning`）→ G5B 分镜 → G6 终检。
- `00_brief.md` 由工作流在 G5 写入 `planning_cap_seconds` 与 `planning_status: 已确认`，未确认不能进入可提交分镜。
- `prompt` 可按当前节点生成给任意 AI/Agent 的执行提示；`complete` 检查输出是否存在/占位符；QA 完成自动跑严格结构校验。
- `.workflow_state.json` 记录模式、节点进度、门禁审批/打回、规划选择和事件历史；不改用户原稿。
- 适配说明：DSH 0.4.0-rc.1 已移除内置 `workflow`/`ralph`，本包为独立可移植工作流，不依赖该工具。

## v1.0.0（2026-12-28）

- 新增：即梦短剧工作室（`/ai-tool/novel`）「剧本 + 资产 + 分镜设计」创作/审核助手。
- 主流程：S0 立项 → G1 故事设定 → G2 分集大纲 → G3 剧本正文 → G4 资产定版 → G5 分镜规划（15s/30s 不可逆门禁）→ G6 三轮质检。
- 参考手册 7 份：证据/范围、平台规则、工作流门禁、剧本方法、资产设计、分镜设计、QA 清单。
- 模板 11 份：从 brief、故事设定、分集大纲、单集剧本，到角色/场景/道具/生图提示、分镜表、逐镜提示词、白模预演计划、QA 报告。
- 校验脚本：检查项目包结构、占位符、资产卡、分镜时长上限、合计一致性、提示词对应、QA 状态。
- 边界：不操作网页、不登录、不上传、不生成、不发布；不锁定模型/价格；不声称已执行。
- 调研依据：访客态页面 + 公开只读 canvas-share + 页面前端文案快照；登录后行为与真实生成质量列为待验证。
