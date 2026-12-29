# tapnow-director-storyboard

**TapNow × 导演分镜融合技能 v1.3.1**

**作者署名：滑板大叔（lincer&麟柯）**

把 `tapnow-storyboard`（资产先于分镜、Seedream 5.5 生图、Seedance 视频提示词、TapNow 画布约束）与 `director-storyboard`（导演分析、空间调度、镜头语言、表演微表情、连续性、三轮 QA）融合成一条工作流：

> 人物/道具/场景文字卡 → **场景文字卡定稿 → 立即生成该场景的导演分析、空间调度、详细分镜、图片提示词、视频提示词、首尾帧、连续性与 QA** → 下一场景
>
> 场景空镜图、角色图、道具图可后补；只生成场景文字卡也能触发分镜与提示词。

> **STEP 0 强制模型选择，分两次问**：① 图片层（单选：Seedream 5.5 / ChatGPT 6.3 Astra）；② 视频层（单选：Seedance 2.0 / ChatGPT 6.3 Astra）。分别写入 `00_brief.md` 再开工；未选层默认补 Seedream 5.5 + Seedance 2.0，并标“默认补层”。

## 安装

把整个 `tapnow-director-storyboard/` 放到 `~/.dsh/skills/tapnow-director-storyboard/`。

## 目录

- `SKILL.md`：主流程、硬原则、每场 8 件套输出契约。
- `references/`：
  - `01-merged-workflow.md` 融合总流程与门禁
  - `02-scene-to-shot-contract.md` 场景→分镜→提示词契约
  - `03-director-and-performance.md` 导演分析/空间/表演/镜头语言
  - `04-seedream-image-prompts.md` 图片提示词（Seedream 5.5 / ChatGPT 6.3 Astra；A–D / 复杂 8 条）
  - `05-seedance-video-prompts.md` 视频提示词（Seedance 2.0 六段结构 / ChatGPT 6.3 Astra 对话式结构）
  - `06-continuity-and-qa.md` 连续性、参考分工、三轮 QA
  - `07-models-and-tapnow-rules.md` 模型参数、TapNow 约束、资产规范
- `templates/`：立项、导演分析、人物/道具、场景、音色、拆场、场景包 8 件套、最终汇总 5 件套。
- `scripts/validate_scene_packet.py`：校验场景包文件、A–D 图片提示词、视频六段、连续性与三轮 QA。

## 用法示例

> 用 `tapnow-director-storyboard` 把《狂妃靠近，王爷在颤抖》EP01 按场景做成 TapNow 分镜包；只生成场景文字卡，文字卡定稿后立即出详细分镜与图片/视频提示词。

启动后会先分别问图片层与视频层的模型；图片/视频若选 ChatGPT 6.3 Astra，提示词改用对应的对话式结构化模板。

先做 `00_brief.md`、`01_director_analysis.md`、人物/场景/道具资产和拆场；之后按场景队列逐场出 `scene_packets/EP01_S01/` 下的 8 份文件。
