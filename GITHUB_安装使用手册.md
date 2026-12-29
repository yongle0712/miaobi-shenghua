# 妙笔生花 · 安装使用手册（GitHub 版）

> **Ai创造灵动世界**
> 短剧 / AI 漫剧全链创作 Agent —— 从一部小说，到分镜成片。
>
> 作者：**滑板大叔（lincer&麟柯）** ｜ 当前版本：**v1.3.0**

---

## 1. 这是什么

妙笔生花是一个本地运行的 AI 创作 Agent 平台，专做**短剧 / AI 漫剧**的前半段生产：

- **小说 → 故事设定 → 分集大纲 → 剧本 → 角色/场景/道具资产 → 初版分镜 → 逐镜提示词 → 三轮质检**（即梦上游工作流，8 个节点、11 个文件）
- **场景文字卡 → TapNow 场景分镜包 8 件套**（导演分析、空间调度、分镜表、图片/视频提示词、首尾帧、连续性、QA）
- **小说类型自动审阅**：读原文自动判题材（22 类），按结果推荐平台与受众，由你点选
- **两步模型向导**：先图片层、再视频层、最后确认任务路线
- 桌面应用（Electron）+ 网页版（纯静态）+ 6 个可装进 DeepSeek Harness 的技能

> 平台不操作即梦 / TapNow 网页、不登录、不报价、不生成视频；所有产物是**可复制、可编辑的文稿与提示词**。
> 模型、价格、积分仍以你在即梦 / TapNow 页面实时看到的为准。

---

## 2. 下载（三选一）

### 方式 A：桌面版（推荐，双击即用）

到本仓库 **Releases → v1.3.0** 下载：

| 系统 | 文件 | 说明 |
|---|---|---|
| macOS（Apple 芯片 M1–M4） | `Miaobi-1.3.0-arm64-mac.zip` | 解压得 `妙笔生花.app`，拖进「应用程序」 |
| Windows x64 | `Miaobi-Setup-1.3.0-x64.exe` | 安装版（可选目录、建桌面快捷方式） |
| Windows x64 | `Miaobi-Portable-1.3.0-x64.exe` | 单文件免安装，双击直接跑 |
| Windows x64 | `Miaobi-1.3.0-win-x64-portable.zip` | 文件夹版：解压后双击 `win-unpacked\妙笔生花.exe` |

**首次打开提示**（未做商业签名）：

- macOS：右键 `妙笔生花.app` → 打开 → 仍要打开；或终端 `xattr -dr com.apple.quarantine "/Applications/妙笔生花.app"`
- Windows：SmartScreen 提示「未知发布者」→ 更多信息 → 仍要运行

### 方式 B：网页版（不装任何东西）

- 克隆或下载本仓库，直接用 Chrome / Edge / Safari 16.4+ 打开 `docs/index.html`
- 或启用 GitHub Pages：`https://<你的用户名>.github.io/miaobi-shenghua/`
- 或本地起个服务（推荐，数据更稳）：

```bash
cd docs
python3 -m http.server 8765 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8765/
```

### 方式 C：把 6 个技能装进 DeepSeek Harness

仓库 `skills/` 是 6 个技能目录（`director-os`、`shortdrama-production-router`、`jimeng-shortdrama-studio`、`tapnow-director-storyboard`、`director-storyboard`、`tapnow-storyboard`）。

```bash
# macOS / Linux
mkdir -p ~/.dsh/skills && cp -R skills/* ~/.dsh/skills/

# Windows PowerShell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.dsh\skills" | Out-Null
Copy-Item -Recurse -Force .\skills\* "$env:USERPROFILE\.dsh\skills\"
```

重启 DeepSeek Harness（或新开会话）后，在会话里说：

```text
用 director-os 做一部短剧：先即梦上游（故事→大纲→剧本→资产→15s初版分镜），
再转 TapNow 风格分镜包；保留 C/L/P ID。
```

---

## 3. 五分钟上手

1. **上传剧本**：首页拖入 `.docx / .txt / .md`；自动提取正文、识别书名与章节数，顶部标题随之更新
2. **项目立项**：两步模型向导（图片层 → 视频层 → 任务路线）→ 填参数 → 「确认立项，进入下一步」
   - 小说「类型」会自动审阅填入；「目标平台 / 受众」按题材推荐（推荐项带标记），自己点选
3. **即梦上游（路线 J→T）**：S0 立项 → G1 故事设定 → G2 分集大纲 → G3 剧本 → G4 资产 → G5 选 15s/30s（选定即锁）→ G5B 分镜 → G6 质检
   - 每步：`生成本阶段草稿`（本地启发式）/ `AI 生成`（用你在 Agent 控制台配置的 OpenAI 兼容接口）/ `校验本阶段`（镜像 validate_package.py 规则）
   - 校验通过点「确认完成 → 下一步」自动跳下一节点；G6 完成自动进 TapNow 导演分析
4. **导演分析 → 场景文字卡 → 场景分镜包 → 终检导出**（TapNow 下游，8 件套）
5. **导出**：终检导出 → 完整 Markdown / 项目 JSON（换电脑用 JSON 迁）

> 右上角「首页」可随时回到上传页，不会清掉项目。
> 上传错了：上传页状态条 / 右侧「当前项目」卡片都有「删除当前小说」，确认后清空整本项目。

---

## 4. 数据与迁移

- 数据存在浏览器 / Electron 的 localStorage（key `director_os_web_v1`），**不在仓库里**
- Electron 数据目录：macOS `~/Library/Application Support/Director OS`，Windows `%APPDATA%\Director OS`
- 跨设备 / 网页↔桌面互转：**终检导出 → 导出项目 JSON → 另一台「导入项目 JSON」**
- 桌面版与旧版 Director OS 共用同一数据目录，改名不丢项目

---

## 5. 从源码构建桌面版

需要 Node.js 20+。

```bash
cd desktop
npm install            # 国内网络慢可加：ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
npm start              # 直接跑
npm run pack:mac       # macOS 打包（zip）
npm run pack:win       # Windows 打包（nsis + portable，建议在 Windows 上执行）
```

`desktop/renderer/` 就是网页版文件（与 `docs/` 同源）。改完网页版记得复制过去再打包。

---

## 6. 仓库结构

```text
miaobi-shenghua/
├─ README.md
├─ GITHUB_上传手册.md        ← 给维护者
├─ GITHUB_安装使用手册.md     ← 本文件
├─ docs/                     ← 网页版（GitHub Pages 可直接托管）
├─ desktop/                  ← Electron 桌面端源码（main.js / renderer / build 图标 / package.json）
├─ skills/                   ← 6 个 DeepSeek Harness 技能
├─ assets/                   ← 截图
└─ release_assets/           ← 安装包暂存（gitignore；只在 Releases 上传）
```

---

## 7. 常见问题

**Q：AI 生成按钮点不动？**
先在「Agent 控制台」填 OpenAI 兼容接口（Base URL / API Key / Model），勾选启用并保存。不填也可以用「本地生成草稿」和「复制 AI 指令」给任意模型。

**Q：模型价格、能不能跑 15s/30s、Seedance 支持多久？**
本平台不锁定、不报价。以即梦 / TapNow 页面当下显示为准；15s/30s 只在 G5 这一步由你选定并锁定（页面选定后不可改）。

**Q：Docx 上传失败？**
用新版 Chrome / Edge / Safari 16.4+（DOCX 解析依赖 `DecompressionStream`）；旧浏览器改传 TXT / MD。

**Q：macOS 提示「已损坏，无法打开」？**
执行 `xattr -dr com.apple.quarantine "/Applications/妙笔生花.app"`，或右键 → 打开。

**Q：Windows 报病毒 / 被拦截？**
未做代码签名，属误报；用文件夹版 zip 解压运行，或在「Windows 安全中心 → 保护历史记录」里允许。

**Q：怎么只做 TapNow，不做即梦？**
立项向导第 3 步选「只用 TapNow 做分镜包」，然后「确认立项」会直接进「导演分析」，跳过即梦上游。

**Q：字号太小 / 想全屏？**
菜单「视图」可放大、全屏、开发者工具；macOS 支持 `⌘+ / ⌘- / Ctrl+⌘F`。

---

## 8. 技术栈与致谢

- Electron 45.8.2（MIT）；渲染层为原生 HTML / CSS / JS，零框架
- 中文毛笔行书字体：**Zhi Mang Xing（志莽行书）**，SIL Open Font License 1.1（见 `docs/fonts/OFL-ZhiMangXing.txt`）
- 本地引擎 `jimeng-engine.js` 镜像了 `jimeng-shortdrama-studio` 的 `validate_package.py` 校验规则
- 作者：**滑板大叔（lincer&麟柯）** ｜ 代码与文档采用 **CC0 1.0 Universal**（见仓库 LICENSE）
