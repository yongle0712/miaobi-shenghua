# director-storyboard

《导演分镜与 AI 视频提示词架构》DSH Skill。

**作者署名：滑板大叔（lincer&麟柯）**

## 安装

把整个 `director-storyboard/` 目录放到：

```
~/.dsh/skills/director-storyboard/
```

或在 DSH 的会话中直接引用本目录。技能入口是 `SKILL.md`。

## 文件

- `SKILL.md`：主流程、硬原则、输出契约。
- `references/`：9 份方法细则。
- `templates/`：00–09 交付模板。
- `scripts/validate_prompt_pack.py`：检查提示词包字段完整性。

## 用法

向助手提供剧本/大纲，并说：

> 用 director-storyboard 做导演分镜与视频提示词

默认先做导演分析与视觉风格，再出分镜表、逐镜提示词、首尾帧、连续性记录与三轮 QA。多集项目先完成第 1 集样板再批量。
