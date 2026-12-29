# 妙笔生花 桌面版（Electron 封装）

> **Ai创造灵动世界**

把网页平台 `director-os-web`（妙笔生花 v1.3.0）原样装进一个桌面窗口：不用开浏览器、不用开终端、双击就走。

- 基于 Electron 45.8.2
- 渲染内容与网页版完全一致：`renderer/` = `director-os-web/` 的 index.html / styles.css / app.js / jimeng-engine.js
- Author: 滑板大叔（lincer&麟柯）

## 产物（dist/）

| 文件 | 平台 | 说明 |
|---|---|---|
| `Miaobi-1.3.0-arm64-mac.zip` | macOS (Apple 芯片) | 解压得 `妙笔生花.app`，拖进「应用程序」 |
| `mac-arm64/妙笔生花.app` | macOS | 未压缩的 .app |
| `Miaobi-1.3.0-win-x64-portable.zip` | Windows x64 | 解压后双击 `win-unpacked/妙笔生花.exe`（免安装） |
| `Miaobi-Setup-1.3.0-x64.exe` | Windows x64 | 安装版 |
| `Miaobi-Portable-1.3.0-x64.exe` | Windows x64 | 单文件免安装版 |

> 未做代码签名。macOS 首次打开如提示"无法验证开发者"：右键 `妙笔生花.app` → 打开 → 仍要打开；
> 或终端执行 `xattr -dr com.apple.quarantine "/Applications/妙笔生花.app"`。
> Windows 首次运行 SmartScreen 提示"更多信息 → 仍要运行"。

## 使用

- 双击 `妙笔生花.exe` / `妙笔生花.app`
- 菜单栏：编辑（复制粘贴）、视图（重新载入 / 开发者工具 / 缩放 / 全屏）、窗口
- 外链用系统浏览器打开；应用内单页
- 数据存在 Electron 的 userData 里（Chromium localStorage）；为避免改名丢数据，代码里固定指向原 `Director OS` 目录：
  - macOS：`~/Library/Application Support/Director OS`
  - Windows：`%APPDATA%\Director OS`
  - 换机/换桌面版与网页版互转：用「终检导出 → 导出项目 JSON / 导入项目 JSON」

## 重新构建

```bash
cd director-os-desktop
npm install                 # 如 Electron 下载慢：ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/
npm start                   # 开发时直接运行
npm run pack:mac            # macOS zip
npm run pack:win            # Windows nsis + portable（在 macOS 上构建需要 Wine；在 Windows 上可直接构建）
```

`package.json > build` 里配置了 appId `com.lincer.director-os`、图标（`build/icon.icns` / `icon.ico`）、产物名。

## 结构

```text
director-os-desktop/
├─ main.js           Electron 主进程（单实例、窗口、中文菜单、外链拦截）
├─ renderer/         网页平台文件（与 director-os-web 同步）
├─ build/            icon.icns / icon.ico / icon.png
├─ package.json      依赖与 electron-builder 配置
└─ dist/             构建产物
```

## 注意

- 应用不联网（除非你在 Agent 控制台里填了自己的 OpenAI 兼容接口）；上传 DOCX 用 Chromium 自带解压。
- 不要直接把 `director-os-web` 的改动忘在桌面版外面：改网页版后把 `renderer/` 重新从 `director-os-web/` 复制一遍再打包。
