/* Director OS · 桌面封装（Electron）
 * Author: 滑板大叔（lincer&麟柯）
 * 主进程：单实例、窗口、中文菜单、外链用系统浏览器打开。
 */
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const APP_TITLE = '妙笔生花';
let mainWindow = null;

// 与旧版「Director OS」共用同一份本地数据目录：改名后不丢已有项目
try {
  app.setPath('userData', path.join(app.getPath('appData'), 'Director OS'));
} catch (e) { /* ignore */ }

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1520,
    height: 980,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: '#060b14',
    title: APP_TITLE,
    show: false,
    icon: path.join(__dirname, 'renderer', 'icon.png'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // 打包冒烟测试用：DOS_SMOKE=<png路径> 时加载完截图并退出（正常使用不触发）
  if (process.env.DOS_SMOKE) {
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const img = await mainWindow.webContents.capturePage();
          require('fs').writeFileSync(process.env.DOS_SMOKE, img.toPNG());
          const info = await mainWindow.webContents.executeJavaScript(
            'JSON.stringify({title:document.title,view:document.querySelector(".view.active").id,home:!!document.getElementById("btnHome"),nav:document.querySelectorAll(".nav-item").length})'
          );
          console.log('SMOKE', info);
        } catch (e) { console.error('SMOKE_ERR', e); }
        app.quit();
      }, 1800);
    });
  }

  // 外部链接交给系统浏览器；应用内保持单页
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{
      label: APP_TITLE,
      submenu: [
        { role: 'about', label: '关于 ' + APP_TITLE },
        { type: 'separator' },
        { role: 'hide', label: '隐藏 ' + APP_TITLE },
        { role: 'hideOthers', label: '隐藏其他' },
        { role: 'unhide', label: '全部显示' },
        { type: 'separator' },
        { role: 'quit', label: '退出 ' + APP_TITLE }
      ]
    }] : []),
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' }, { role: 'redo', label: '重做' }, { type: 'separator' },
        { role: 'cut', label: '剪切' }, { role: 'copy', label: '复制' }, { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' }
      ]
    },
    {
      label: '视图',
      submenu: [
        { role: 'reload', label: '重新载入' }, { role: 'toggleDevTools', label: '开发者工具' },
        { type: 'separator' },
        { role: 'resetZoom', label: '实际大小' }, { role: 'zoomIn', label: '放大' }, { role: 'zoomOut', label: '缩小' },
        { type: 'separator' }, { role: 'togglefullscreen', label: '切换全屏' }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize', label: '最小化' },
        ...(isMac ? [{ role: 'zoom', label: '缩放' }, { type: 'separator' }, { role: 'front', label: '前置全部窗口' }] : [{ role: 'close', label: '关闭' }])
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    app.setName(APP_TITLE);
    buildMenu();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
