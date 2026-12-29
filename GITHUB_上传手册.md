# GitHub 上传手册 · 妙笔生花 v1.3.0

> 面向作者本人：把「妙笔生花」传到 GitHub 的完整步骤。
> 大原则：**源码 / 文档进仓库；安装包（>100MB）放 Releases。**

---

## 0. 先准备

1. 注册 / 登录 GitHub：https://github.com
2. 安装 Git：
   - macOS：终端执行 `git --version`，没有就 `xcode-select --install` 或 `brew install git`
   - Windows：下载 https://git-scm.com/download/win 安装（一路默认）
3. 配置身份（只做一次）：

```bash
git config --global user.name "你的名字或英文ID"
git config --global user.email "你的GitHub邮箱"
```

4. 本手册用到的目录（在 `miaobi-shenghua/` 里）：

```text
miaobi-shenghua/
├─ README.md                    ← 仓库首页（GitHub 会显示）
├─ GITHUB_上传手册.md            ← 本文件
├─ GITHUB_安装使用手册.md        ← 给使用者看的
├─ RELEASE_NOTES.md             ← v1.3.0 更新说明
├─ .gitignore
├─ docs/                        ← 网页版（可开 GitHub Pages 直接在线用）
├─ desktop/                     ← Electron 桌面端源码（不含 node_modules / dist）
├─ skills/                      ← 6 个 DeepSeek Harness 技能
├─ assets/                      ← README 用的截图
└─ release_assets/              ← 安装包（已 gitignore，只拿去传 Releases）
   ├─ Miaobi-1.3.0-arm64-mac.zip
   ├─ Miaobi-Setup-1.3.0-x64.exe
   ├─ Miaobi-Portable-1.3.0-x64.exe
   └─ Miaobi-1.3.0-win-x64-portable.zip
```

---

## 1. 在 GitHub 建一个空仓库

1. 右上角 **+ → New repository**
2. 填写：
   - Repository name：`miaobi-shenghua`（也可用 `director-os`）
   - Description：`妙笔生花 · Ai创造灵动世界 — 短剧 / AI 漫剧全链创作 Agent（即梦上游 + TapNow 分镜包）`
   - Public / Private 自选（要别人能下载就用 Public）
   - **不要勾** Add a README / .gitignore / license（本地已有）
3. 点 **Create repository**，复制页面上的 HTTPS 地址，形如：
   `https://github.com/<你的用户名>/miaobi-shenghua.git`

---

## 2. 本地初始化并推送源码

在 `miaobi-shenghua/` 目录打开终端（Windows 可在文件夹地址栏输入 `cmd` 回车）：

```bash
git init -b main
git add .
git status                 # 确认没有 node_modules / .zip / .exe 被加进来
git commit -m "feat: 妙笔生花 v1.3.0 — Ai创造灵动世界"
git remote add origin https://github.com/<你的用户名>/miaobi-shenghua.git
git push -u origin main
```

**第一次推送会要账号密码**：GitHub 早就不能直接用登录密码，要改用 **Personal Access Token (PAT)**：

1. GitHub 头像 → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token
2. Repository access 选 `miaobi-shenghua`；Permissions：Contents = Read and write（其余默认）
3. 生成后复制 `github_pat_...`，在 `git push` 的 Password 提示处粘贴（不是账号密码）

> 更省事的替代：装 GitHub CLI，`gh auth login` 登录后直接用 `gh repo create miaobi-shenghua --public --source=. --push`。

> `.gitignore` 已忽略：`node_modules/`、`dist/`、`release_assets/`、`.DS_Store`、`.npm-cache/`、`.chrome-*`。
> 如果 `git status` 里出现了安装包或 node_modules，先检查 `.gitignore` 是否生效。

---

## 3. 安装包放 Releases（不能进仓库：单文件 > 100MB 会被拒）

仓库里 `release_assets/` 只是暂存，**不要 commit**。到 GitHub 网页上传：

1. 打开仓库 → 右侧 **Releases** → **Draft a new release**
2. **Choose a tag**：输入 `v1.3.0` → 选 “+ Create new tag: v1.3.0 on publish”
3. Release title：`妙笔生花 v1.3.0 · Ai创造灵动世界`
4. Describe：粘贴 `RELEASE_NOTES.md` 的内容
5. 把 `release_assets/` 里的 4 个文件拖进底部 **Attach binaries by dropping them here**
   - `Miaobi-1.3.0-arm64-mac.zip`（macOS Apple 芯片）
   - `Miaobi-Setup-1.3.0-x64.exe`（Windows 安装版）
   - `Miaobi-Portable-1.3.0-x64.exe`（Windows 单文件便携版）
   - `Miaobi-1.3.0-win-x64-portable.zip`（Windows 文件夹便携版）
6. **Publish release**

有 `gh` CLI 的话一次搞定：

```bash
gh release create v1.3.0 \
  --title "妙笔生花 v1.3.0 · Ai创造灵动世界" \
  --notes-file RELEASE_NOTES.md \
  release_assets/Miaobi-1.3.0-arm64-mac.zip \
  release_assets/Miaobi-Setup-1.3.0-x64.exe \
  release_assets/Miaobi-Portable-1.3.0-x64.exe \
  release_assets/Miaobi-1.3.0-win-x64-portable.zip
```

---

## 4. 仓库设置（建议）

- 仓库页 **⚙ Settings → General → Description / Website / Topics**：
  - Description 同上
  - Topics：`short-drama` `ai-agent` `electron` `jimeng` `tapnow` `deepseek-harness`
- **开启 GitHub Pages（可选，让网页版在线可用）**：
  - Settings → Pages → Build and deployment → Source = Deploy from a branch
  - Branch = `main`，目录选 **`/docs`** → Save
  - 1–2 分钟后访问 `https://<用户名>.github.io/miaobi-shenghua/`
  - 网页版的 localStorage、字体、DOCX 解析都支持 https；注意 Pages 只发布 `docs/`，不影响 Releases
- **About** 里可以加一条链接指向 Releases。

---

## 5. 以后怎么更新版本

1. 改文件，同步版本号：
   - `docs/index.html` 侧边栏底部的 `v1.3.0`
   - `desktop/package.json` 的 `version` 与 `artifactName`（可选）
   - `README.md` 里的版本与截图
2. 提交并推送：

```bash
git add -A
git commit -m "feat: v1.3.1 — 更新内容一句话"
git push
```

3. 打标签、发新 Release：

```bash
git tag v1.3.1
git push origin v1.3.1
# 然后照第 3 步在网页或 gh release create 上传新的安装包
```

4. 桌面端重新打包（需要 Node 20+）：

```bash
cd desktop
npm install
npm run pack:mac      # macOS → dist/Miaobi-<版本>-arm64-mac.zip
npm run pack:win      # Windows → 在 Windows 上直接跑；macOS 上要装 Wine
```

Windows 单文件便携版在 macOS 上的命令：`npx electron-builder --win portable --x64`。

---

## 6. 常见问题

| 问题 | 解决 |
|---|---|
| `remote: Support for password authentication was removed` | 用 PAT（第 2 步）或 `gh auth login` |
| `Remote: File ... is 105.00 MB; this exceeds GitHub's file size limit of 100.00 MB` | 安装包放 Releases，别 commit；`release_assets/` 已在 .gitignore 里 |
| `error: remote origin already exists` | `git remote set-url origin <地址>` |
| 推上去发现 node_modules 进去了 | `git rm -r --cached node_modules && git commit -m "chore: drop node_modules"`，再确认 `.gitignore` |
| 默认分支叫 master 而不是 main | `git branch -M main` 后再 push |
| Windows 下中文文件名乱码 | `git config --global core.quotepath false` |
| 想清理历史里的大文件 | 重新初始化仓库最省事：删 `.git` 后按第 2 步重来 |
