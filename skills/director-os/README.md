# director-os

**Director OS · 短剧 / AI 漫剧生产总控 v1.0.0**  
**Author: 滑板大叔（lincer&麟柯）**

## 定位

唯一总入口 / 总控制片人。你只对它说“做一部短剧”“把这个剧本做成 TapNow 包”“审一下分镜”，它负责判断：

- 目标平台：即梦 / TapNow / 两者都要 / 通用 / 旧版
- 阶段：故事 / 剧本 / 资产 / 初版分镜 / TapNow 场景包 / 审核 / 迁移
- 该加载哪个子技能
- 下一步怎么走、哪些门要你确认

## 子技能地图

| 目标 | 子技能 |
|---|---|
| 即梦上游：故事/大纲/剧本/资产/15s或30s初版分镜 | `jimeng-shortdrama-studio` |
| TapNow 下游：场景文字卡 → 8 件套分镜包 | `tapnow-director-storyboard` |
| 通用导演方法 | `director-storyboard` |
| 旧版 TapNow（Element/九宫格/音色字幕） | `tapnow-storyboard` |
| 路由与交接契约 | `shortdrama-production-router` |

## 固定规则

- 即梦负责故事/大纲/剧本/资产/初版分镜；TapNow 只做 TapNow 风格分镜包。
- C/L/P ID 共同桥接，不重新编号。
- TapNow 模型：图片层 Seedream 5.5 / ChatGPT 6.3 Astra；视频层 Seedance 2.0 / ChatGPT 6.3 Astra。
- 即梦：页面当前模型、价格、积分实时确认，不硬编码。
- 15s/30s 只属于 `jimeng-shortdrama-studio`；TapNow 继续场景文字卡 + 3–5s 镜头包。
- `tapnow-storyboard` 旧版保留，TapNow 默认优先 `tapnow-director-storyboard`。
- 网页工作台只服务 TapNow；即梦走 CLI/技能。

## 文件

- `SKILL.md`：总控流程与路由
- `references/01-routing-matrix.md`
- `references/02-daily-playbooks.md`
- `references/03-job-ticket.md`
- `templates/00_job_ticket.md`

## 用法

```text
用 director-os 做一部短剧：先即梦上游（故事→大纲→剧本→资产→15s初版分镜），
再转 TapNow 风格分镜包；保留 C/L/P ID。
```

或：

```text
用 director-os 审一下这份剧本/分镜，先别改原文，只给问题清单和最小改法。
```
