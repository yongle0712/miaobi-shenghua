# WORKFLOW NODE · G5B 分镜与逐镜提示词

项目：`{{project_dir}}`。已锁定规划方式：`{{planning_cap}}s 上限/片段`。

## 任务
读取 `00_brief.md`、`01_story_bible.md`、`02_episode_outline.md`、`03_scripts/`、`04_assets/`、`{{skill_dir}}/references/06-storyboard-design.md`、`{{skill_dir}}/templates/EP01_storyboard.md`、`{{skill_dir}}/templates/EP01_prompts.md`、`{{skill_dir}}/templates/EP01_previz.md`。为本项目需覆盖的每一集生成三份文件：

- `{{project_dir}}/05_storyboards/EPxx_storyboard.md`
- `{{project_dir}}/05_storyboards/EPxx_prompts.md`
- `{{project_dir}}/05_storyboards/EPxx_previz.md`

## 必做
- 若缺少 `03_scripts/` 分集剧本或角色/场景/道具锚点，不凭记忆/空想补造；先报告缺件，建议先用 `assets` 模式或向用户索要材料。
- 每镜一个叙事目的/主行动；镜号 `EPxx-Cxxx`，提示词块 `PT-EPxx-Cxxx` 一一对应。
- 每镜明确时长（数字），不得超过 `{{planning_cap}}s`；表头分镜合计必须等于各行时长合计；与集目标时长超10%时说明删/并/调整。
- 参考仅引用已建资产ID；未生成图写 `@待生成`/文字锚点，不虚构。
- 每镜提示块：页面参数（提交前核对）、参考分配、首帧/关键帧提示、视频提示、保持与禁止、白模/预演。非空，无占位符。
- 白模只在确实有益的动作/走位/运镜/长镜头建议；至少1镜且提示词非空、按秒计费提醒、不继承白模外观/音轨等。
- 保持每镜≤上限、分镜与提示块对应、合计一致。完成后停下汇报：镜头数/总时长/风险镜/白模建议/待用户核对。

## 输出
只写 `05_storyboards/` 下每集三份文件；不改剧本原文和 brief 的其他内容。
