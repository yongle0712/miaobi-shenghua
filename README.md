# 妙笔生花 · Ai创造灵动世界

<p align="center">
  <img src="assets/logo-full.png" alt="妙笔生花" width="620" />
</p>

<p align="center">
  <b>短剧 / AI 漫剧 全链创作 Agent</b> —— 从一部小说，到分镜成片
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.3.0-6ee7ff?style=flat-square" />
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-8aa0b8?style=flat-square" />
  <img src="https://img.shields.io/badge/Electron-45.8.2-9fe8ff?style=flat-square" />
  <img src="https://img.shields.io/badge/license-CC0--1.0-8aa0b8?style=flat-square" />
</p>

> 作者：**滑板大叔（lincer&麟柯）**

![首页 Banner](assets/preview_banner.png)

## ✨ 它是什么

一个本地运行的 AI 创作 Agent 平台，把**即梦上游**（故事 / 大纲 / 剧本 / 资产 / 初版分镜）和 **TapNow 下游**（场景文字卡 → 8 件套分镜包）收进同一张工作台：

- 🎬 **即梦上游工作流**：S0 立项 → G1 故事设定 → G2 分集大纲 → G3 剧本 → G4 资产 → G5 锁定 15s/30s → G5B 分镜 + 逐镜提示词 + 白模预演 → G6 三轮质检；每步可本地生成草稿 / AI 生成 / 按校验器规则校验，通过后自动进下一步
- 🎞 **TapNow 场景分镜包**：场景文字卡定稿即解锁该场 8 件套（导演分析、空间调度、分镜表、图片/视频提示词、首尾帧、连续性、QA）
- 🧠 **小说类型自动审阅**：读原文自动判 22 类题材，按结果推荐平台与受众人群，由你点选
- 🧭 **两步模型向导**：先选图片层 → 自动跳到视频层 → 确认任务路线
- 🖊 **品牌**：妙笔生花（毛笔行书 · 志莽行书 OFL）
- 🖥 **三种形态**：桌面应用（Electron）/ 纯静态网页版 / 6 个 DeepSeek Harness 技能

## 📦 下载安装

到 **Releases → v1.3.0** 下载：

| 系统 | 文件 | 说明 |
|---|---|---|
| macOS（Apple 芯片） | `Miaobi-1.3.0-arm64-mac.zip` | 解压得 `妙笔生花.app`，拖进「应用程序」 |
| Windows x64 | `Miaobi-Setup-1.3.0-x64.exe` | 安装版（可选目录 + 桌面快捷方式） |
| Windows x64 | `Miaobi-Portable-1.3.0-x64.exe` | 单文件免安装，双击即用 |
| Windows x64 | `Miaobi-1.3.0-win-x64-portable.zip` | 文件夹版：解压后运行 `win-unpacked\妙笔生花.exe` |

> 未做商业签名：macOS 首次右键 → 打开 → 仍要打开；Windows SmartScreen 选「更多信息 → 仍要运行」。
> 不想装桌面版：直接用 Chrome / Edge / Safari 16.4+ 打开 `docs/index.html`，或启用 GitHub Pages 访问。

完整安装 / 使用说明见 👉 [GITHUB_安装使用手册.md](GITHUB_安装使用手册.md)  
要往 GitHub 传新版本见 👉 [GITHUB_上传手册.md](GITHUB_上传手册.md)

## 🖼 截图

| 首页 Banner | 类型自动审阅 + 平台受众推荐 |
|---|---|
| ![banner](assets/preview_banner.png) | ![genre](assets/preview_genre_auto.png) |

| 即梦上游 · 15s/30s 决策门 | 场景分镜包 |
|---|---|
| ![gate](assets/preview_jm_gate.png) | ![desktop](assets/preview_desktop_app.png) |

## 🚀 五分钟上手

1. **上传剧本**：拖入 `.docx / .txt / .md`，自动识别书名、章节数，顶部标题同步更新
2. **项目立项**：两步模型向导 → 填参数 → 「确认立项，进入下一步」；类型自动审阅，平台/受众按推荐点选
3. **即梦上游**：每步「生成本阶段草稿」→「校验本阶段」→「确认完成 → 下一步」；G5 选 15s/30s（选定即锁）；G6 完成自动进 TapNow 导演分析
4. **TapNow 下游**：导演分析 → 场景文字卡（定稿解锁分镜包）→ 8 件套 → 终检导出
5. **导出**：完整 Markdown / 项目 JSON；换设备用 JSON 导入导出

> AI 生成需在「Agent 控制台」填自己的 OpenAI 兼容接口；不填也能用本地草稿 + 复制 AI 指令给任意模型（如 ChatGPT / DeepSeek）。

## 🧩 目录结构

```text
miaobi-shenghua/
├─ docs/                     ← 网页版（GitHub Pages 可直接托管）
│  ├─ index.html / app.js / styles.css / jimeng-engine.js
│  ├─ brand/  fonts/  favicon.png
├─ desktop/                  ← Electron 桌面端源码
│  ├─ main.js  package.json  renderer/  build/（图标）
├─ skills/                   ← 6 个 DeepSeek Harness 技能
│  ├─ director-os  shortdrama-production-router  jimeng-shortdrama-studio
│  ├─ tapnow-director-storyboard  director-storyboard  tapnow-storyboard
├─ assets/                   ← 截图
├─ release_assets/           ← 安装包暂存（gitignore，仅上传 Releases）
├─ GITHUB_安装使用手册.md
├─ GITHUB_上传手册.md
└─ README.md
```

## 🛠 从源码构建

```bash
cd desktop
npm install
npm start            # 直接运行
npm run pack:mac     # macOS → 妙笔生花.app / zip
npm run pack:win     # Windows → 安装版 + 便携版（建议在 Windows 上执行）
```

网页版无构建步骤：直接打开 `docs/index.html`，或 `cd docs && python3 -m http.server 8765`。

## 🔐 说明

- 本平台**不联网、不登录、不操作即梦 / TapNow 页面、不生成视频、不报价**；模型 / 价格 / 积分以你在对应平台页面看到的为准
- 所有项目数据只存在本地（浏览器 / Electron 的 localStorage），随你导出的 JSON 迁移
- 角色 / 场景 / 道具 / 台词是本地启发式初稿，发布前请人工审校；忠实原作、尊重版权

## 📜 许可与致谢

- 代码与文档 © 2026 **滑板大叔（lincer&麟柯）**，采用 **CC0 1.0 Universal**（公共领域贡献，见 [LICENSE](LICENSE)）
- 行书字体：[**Zhi Mang Xing（志莽行书）**](https://github.com/googlefonts/zhimangxing)，SIL Open Font License 1.1
- 桌面封装：[Electron](https://www.electronjs.org/)（MIT）
- 校验规则镜像自 `jimeng-shortdrama-studio` 的 `validate_package.py`
