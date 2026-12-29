# 01 平台/阶段/子技能路由矩阵

## 平台判定

| 信号 | 路由 |
|---|---|
| 即梦 / jimeng / `/ai-tool/novel` / 短剧工作室 | J |
| TapNow / tapnow.tv / 场景文字卡 / Element / 九宫格 | T |
| “两个都要 / 即梦做完转 TapNow” | J→T |
| “通用导演 / 镜头语言 / 不绑定平台” | D |
| “旧版 TapNow / 九宫格 / 角色原型 / 音色字幕” | LEGACY（`tapnow-storyboard`） |
| 仅“审一下 / 找 bug” | 按当前项目所属平台 + QA |

平台不明确时只问：**目标平台是即梦、TapNow，还是两者都要？**

## 阶段判定

| 已有素材 | 下一步 |
|---|---|
| 只有创意/一句话 | J：brief → story bible → outline |
| 有故事/大纲 | J：outline/script |
| 有剧本 | J：assets → initial storyboard；或 review |
| 有剧本+资产 | J：storyboard；或 T：scene cards |
| 有剧本+资产+初版分镜 | T：scene text card → scene packet |
| 有 TapNow 场景包，要终检 | T：QA/导出 |
| 作者要“先审不改” | review；先问题清单，后最小改法 |

## 输出约定

- 每个路由必须写 `ROUTE / TASK / STAGE / LOAD / NEXT`。
- 不在主技能里重复子技能内容；加载子技能后按其输出契约执行。
- 跨平台时先 J 后 T；不跳过 J 资产/初版分镜。

## 交接

- C/L/P ID 不改号；`C001-A` → `C001_状态`。
- 初版镜 `EP01-C001` → `EP01-S01-C001` 起；允许 1→N；记录 `source_shot_id` / `source_note`。
- 详见 `shortdrama-production-router/references/handoff-contract.md`。
