# shortdrama-production-router

**短剧生产统一路由入口 v1.0.1**  
**Author: 滑板大叔（lincer&麟柯）**

## 作用

把多套短剧/AI漫剧技能按“平台 + 阶段”路由，不再让用户手动记忆应该调用哪个：

- **即梦目标** → `jimeng-shortdrama-studio`
- **TapNow 目标** → `tapnow-director-storyboard`
- **即梦做上游 → TapNow 风格包** → 先 `jimeng-shortdrama-studio`，再 `tapnow-director-storyboard`
- **通用导演方法** → `director-storyboard`
- **旧版 TapNow 流程** → `tapnow-storyboard`（仅明确要求时）

## 已确认的总分工

- 即梦技能负责：故事 / 大纲 / 剧本 / 资产 / 初版分镜
- TapNow 技能只做：TapNow 风格分镜包
- C/L/P ID 作为共同桥接
- 模型分平台：TapNow 按现有图片/视频层选择；即梦按页面当前模型列表实时确认
- 15s/30s 门只属于 `jimeng-shortdrama-studio`；TapNow 用场景文字卡 + 3–5s 镜头包
- 网页工作台只服务 TapNow；即梦走 CLI / 技能

## 文件

- `SKILL.md`：平台识别、路由规则、子技能职责、交付顺序
- `references/handoff-contract.md`：jimeng 产物 → TapNow 产物的资产/场次/镜号交接表

## 用法

```text
用 shortdrama-production-router：
先做即梦上游（故事→大纲→剧本→资产→15s/30s 初版分镜），
再把同一套 C/L/P 资产与初版分镜交接给 TapNow 风格场景分镜包。
```

平台未说明时，路由会先只问一个关键问题：**目标平台是即梦、TapNow，还是两者都要？**
