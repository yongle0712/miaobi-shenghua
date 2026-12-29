# 变更记录

## v1.0.1（2026-12-28）

- 按测试审查修复交接契约：明确“1 个 jimeng 初版镜可拆成多个 TapNow 3–5s 镜”，并加入 `source_shot_id` / `source_note` 规则与 EP01-S01 的 1→N 示例。
- 修复 `EP01-C001 → EP01-S01-C001` 被误解为一对一的问题；补充“剧本正文节拍可作为新增 TapNow 镜，但必须标 source_note，不得伪装原初版镜”。
- 未改动任何子技能文件。

## v1.0.0（2026-12-28）

- 按用户 Q1–Q8 决策新建统一路由技能。
- 固化平台路由：即梦 → `jimeng-shortdrama-studio`；TapNow → `tapnow-director-storyboard`；两者都要 → 即梦上游 → TapNow 风格包；通用方法 → `director-storyboard`；旧版 TapNow → `tapnow-storyboard`。
- 写入职责边界：即梦负责故事/大纲/剧本/资产/初版分镜；TapNow 只做 TapNow 风格分镜包。
- 写入 C/L/P ID 交接契约、分平台模型策略、15s/30s 门禁边界与交付顺序。
- 不改动任何已有子技能。
