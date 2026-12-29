# 妙笔生花 v1.3.0 · Release Notes

**Ai创造灵动世界** — 短剧 / AI 漫剧全链创作 Agent

## 新增

- **首页 Banner**：标题「Ai创造灵动世界」，搭配「妙笔生花」毛笔行书品牌与 Logo
- **品牌焕新**：Agent 正式命名「妙笔生花」；侧边栏 · 顶栏 · 窗口标题 · 桌面应用名 · 图标全部统一
- **Logo 套装**：`logo-mark`（圆形墨章 + 妙 + AI 印）、`logo-brush`（妙笔生花行书字）、`logo-full`（横版组合）、`favicon`、桌面图标（icns / ico / png）
- **行书字体**：内置 Zhi Mang Xing（志莽行书，SIL OFL 1.1），离线可用，Windows / macOS 一致
- **侧边栏左下角**：作者署名下方显示版本号 `v1.3.0`
- **GitHub 文档**：《GITHUB_上传手册》《GITHUB_安装使用手册》与仓库 README

## 桌面封装

- macOS（Apple 芯片）`Miaobi-1.3.0-arm64-mac.zip` — ad-hoc 签名
- Windows x64 安装版 `Miaobi-Setup-1.3.0-x64.exe`
- Windows x64 单文件便携版 `Miaobi-Portable-1.3.0-x64.exe`
- Windows x64 文件夹便携版 `Miaobi-1.3.0-win-x64-portable.zip`
- 桌面端与旧版共用数据目录（`Director OS`），改名不丢项目

## 继承自 v1.2.x 的能力

- 两步模型向导（图片层 → 视频层 → 任务路线，确认后自动进下一步）
- 即梦上游 8 节点 / 11 文件工作流（S0 → G1 → G2 → G3 → G4 → G5 15s/30s → G5B → G6）
- 本地草稿生成 + AI 生成 + 校验器规则镜像 + 门禁自动跳转
- 小说类型自动审阅（22 类题材）+ 平台 / 受众人群推荐（由用户点选）
- 顶部右上角「首页」按钮（不清空项目）
- 「删除当前小说」一键清空并回到上传起点
- 上传 DOCX 自动提取正文 / 书名 / 章节数

## 已知

- 未做代码签名 / 公证：macOS 首次需右键打开，Windows SmartScreen 需「仍要运行」
- macOS 包仅提供 arm64；Windows 包仅提供 x64
- 即梦 / TapNow 的模型、价格、积分、时长限制以平台页面实时为准，本软件不锁定、不报价

作者：**滑板大叔（lincer&麟柯）**
