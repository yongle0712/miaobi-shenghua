# 02 日常任务 Playbooks

## P1 从零做一部短剧（全链）

1. 平台：即梦 / TapNow / 两个都要。
2. J：brief → story bible → outline（G1/G2 可停）→ script（G3）→ assets（G4）→ initial storyboard（G5 先确认 15/30）→ QA。
3. T（如需要）：STEP 0 图片/视频模型分层问 → 场景文字卡 → 场景分镜包 8 件套。
4. 导出。

## P2 即梦只做剧本

`jimeng-shortdrama-studio` script 模式：brief、story bible、outline、EPxx_script、QA。不要自动做资产/分镜。

## P3 剧本医生

只诊断：大结构→分集钩子→人物动机→台词可拍性→最小改法；引用原句/场次。未经授权不改原文。

## P4 只做资产

`jimeng-shortdrama-studio` assets 模式：characters/scenes_props/asset_prompts 三件；未生成参考图标 `@待生成`。

## P5 只做初版分镜

`jimeng` storyboard 模式：先确认 15s/30s；输出 EPxx_storyboard / prompts / previz；缺资产先补资产卡。

## P6 只做 TapNow 场景分镜

`tapnow-director-storyboard`：先分两次问图片/视频模型；场景文字卡定稿 → 场景包；3–5s/镜；一镜一主行动。

## P7 即梦 → TapNow 迁移

1. 读 jimeng 项目文件：`03_scripts`、`04_assets`、`05_storyboards`。
2. 保留 C/L/P ID；状态后缀映射。
3. 初版镜拆 3–5s TapNow 镜，记录 `source_shot_id`/`source_note`。
4. 场景文字卡继承空间/主光/门窗；TapNow 只做导演层分包，不重写故事。

## P8 审核 / bug 查找

1. 跑结构校验（jimeng `validate_package.py`；TapNow `validate_scene_packet.py`）。
2. 逐项查：逐镜参考、起始/结束状态、时长、口型/OS、模型门、工作流状态、资产覆盖、剧透边界。
3. 输出问题清单：严重度/位置/证据/最小修法。
4. 不擅自改原文件；用户说修再修。
