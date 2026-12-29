# WORKFLOW NODE · G4 全剧资产定版

项目：`{{project_dir}}`。

## 任务
读取 `00_brief.md`、`01_story_bible.md`、`02_episode_outline.md`、`03_scripts/` 及 `{{skill_dir}}/references/05-asset-design.md`、`{{skill_dir}}/templates/characters.md`、`{{skill_dir}}/templates/scenes_props.md`、`{{skill_dir}}/templates/asset_prompts.md`，生成：
- `{{project_dir}}/04_assets/characters.md`
- `{{project_dir}}/04_assets/scenes_props.md`
- `{{project_dir}}/04_assets/asset_prompts.md`

## 必做
- 每个有台词/重要行动的角色有 `Cxxx` 卡；每个重要地点有 `Lxxx` 卡；关键/被交接/有状态变化的道具有 `Pxxx` 卡。
- 角色3–5条不变锚点+服装/状态版本+禁止漂移；场景有空间结构/主光/可站人区；道具写初始位置/流转。
- 生图提示卡 `AP-...` 写清用途、参考职责、画面提示、负面约束、验收重点；未生成图标 `@待生成`，不虚构已有图。
- 比例/清晰度/模型是页面参数，写“提交前核对”；不要硬编码多视图限制为所有生成。
- 提醒用户：角色/场景设定图会应用到整部剧集，确认后再进分镜。完成后停下等 G4。

## 输出
只写 `04_assets/` 下三份文件，不改用户原剧本。
