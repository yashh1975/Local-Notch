import {
  app,
  BrowserWindow,
  desktopCapturer,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  Tray,
} from 'electron';
import * as fs from 'fs/promises';
import * as path from 'path';
import { parseDocumentFile } from './parsers';
import { loadScripts, saveScripts, ScriptItem } from './storage';

const DEFAULT_WIDTH = 740;
const DEFAULT_HEIGHT = 300;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
const windowState = {
  contentProtected: true,
  skipTaskbar: false,
  clickThrough: false,
  alwaysOnTop: true,
};

function getClampedSize(targetW: number, targetH: number): { width: number; height: number } {
  const { workArea } = screen.getPrimaryDisplay();
  return {
    width: Math.max(400, Math.min(Math.round(workArea.width * 0.9), Math.round(targetW))),
    height: Math.max(180, Math.min(Math.round(workArea.height * 0.88), Math.round(targetH))),
  };
}

function getTopCenterPosition(width: number): { x: number; y: number } {
  const { workArea } = screen.getPrimaryDisplay();
  return {
    x: Math.round(workArea.x + (workArea.width - width) / 2),
    y: workArea.y + 8,
  };
}

function applyProtection(win: BrowserWindow): void {
  // On Windows 10 2004+ / Windows 11, setContentProtection(true) sets
  // SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE) so screen shares and
  // recordings cannot capture this window.
  win.setContentProtection(windowState.contentProtected);
  win.setAlwaysOnTop(windowState.alwaysOnTop, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setSkipTaskbar(windowState.skipTaskbar);
}

function createMainWindow(): BrowserWindow {
  const { width, height } = getClampedSize(DEFAULT_WIDTH, DEFAULT_HEIGHT);
  const { x, y } = getTopCenterPosition(width);

  const win = new BrowserWindow({
    title: 'Local Notch',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    width,
    height,
    minWidth: 400,
    minHeight: 180,
    x,
    y,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: true,
    movable: true,
    alwaysOnTop: true,
    skipTaskbar: windowState.skipTaskbar,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  applyProtection(win);

  const devUrl = process.env.VITE_DEV_SERVER_URL ?? 'http://localhost:5173';
  const distIndex = path.join(__dirname, '..', 'dist', 'index.html');

  if (!app.isPackaged && process.env.NODE_ENV !== 'production') {
    win.loadURL(devUrl).catch(() => win.loadFile(distIndex));
  } else {
    win.loadFile(distIndex);
  }

  return win;
}

function registerShortcuts(win: BrowserWindow): void {
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    if (win.isVisible()) {
      win.hide();
    } else {
      win.showInactive();
    }
  });

  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    win.webContents.send('shortcut:action', 'toggle-play');
  });

  const toggleClickThrough = () => {
    windowState.clickThrough = !windowState.clickThrough;
    win.setIgnoreMouseEvents(windowState.clickThrough, { forward: true });
    win.webContents.send('shortcut:action', 'toggle-click-through');
  };

  globalShortcut.register('CommandOrControl+Shift+M', toggleClickThrough);
  globalShortcut.register('Alt+Shift+M', toggleClickThrough);

  globalShortcut.register('CommandOrControl+Shift+Tab', () => {
    windowState.skipTaskbar = !windowState.skipTaskbar;
    win.setSkipTaskbar(windowState.skipTaskbar);
    win.webContents.send('shortcut:action', 'toggle-skip-taskbar');
  });
}

function registerIpcHandlers(): void {
  ipcMain.handle('window:get-status', () => ({ ...windowState }));

  ipcMain.handle('window:set-content-protection', (_e, enabled: boolean) => {
    windowState.contentProtected = Boolean(enabled);
    if (mainWindow) {
      mainWindow.setContentProtection(windowState.contentProtected);
    }
    return { ...windowState };
  });

  ipcMain.handle('window:set-skip-taskbar', (_e, enabled: boolean) => {
    windowState.skipTaskbar = Boolean(enabled);
    if (mainWindow) {
      mainWindow.setSkipTaskbar(windowState.skipTaskbar);
    }
    return { ...windowState };
  });

  ipcMain.handle('window:set-click-through', (_e, enabled: boolean) => {
    windowState.clickThrough = Boolean(enabled);
    if (mainWindow) {
      mainWindow.setIgnoreMouseEvents(windowState.clickThrough, { forward: true });
    }
    return { ...windowState };
  });

  ipcMain.handle('window:snap-top-center', () => {
    if (!mainWindow) return;
    const [width] = mainWindow.getSize();
    const { x, y } = getTopCenterPosition(width);
    mainWindow.setPosition(x, y, true);
  });

  ipcMain.handle('window:resize-preset', (_e, width: number, height: number) => {
    if (!mainWindow) return;
    const clamped = getClampedSize(width, height);
    mainWindow.setSize(clamped.width, clamped.height, true);
  });

  ipcMain.handle('window:hide', () => {
    mainWindow?.hide();
  });

  ipcMain.handle('app:close', () => {
    app.quit();
  });

  ipcMain.handle('scripts:load', () => loadScripts());
  ipcMain.handle('scripts:save', (_e, scripts: ScriptItem[]) => saveScripts(scripts));

  ipcMain.handle('doc:open-dialog', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Script Document',
      properties: ['openFile'],
      filters: [
        { name: 'Documents', extensions: ['pdf', 'doc', 'docx', 'txt', 'md'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return parseDocumentFile(result.filePaths[0]);
  });

  ipcMain.handle('doc:parse-path', (_e, filePath: string) => parseDocumentFile(filePath));

  ipcMain.handle('recorder:get-sources', async () => {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 320, height: 180 },
    });
    return sources.map((s) => ({
      id: s.id,
      name: s.name,
      thumbnailDataUrl: s.thumbnail.toDataURL(),
    }));
  });

  ipcMain.handle('recorder:save-file', async (_e, buffer: ArrayBuffer, suggestedName: string) => {
    if (!mainWindow) return null;
    const defaultDir = app.getPath('videos');
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Save Recording',
      defaultPath: path.join(defaultDir, suggestedName),
      filters: [{ name: 'WebM Video', extensions: ['webm'] }],
    });
    if (result.canceled || !result.filePath) return null;
    await fs.writeFile(result.filePath, Buffer.from(buffer));
    return result.filePath;
  });
}

function toggleWindowVisibility(win: BrowserWindow): void {
  if (win.isVisible()) {
    win.hide();
  } else {
    win.showInactive();
  }
}

function createTray(win: BrowserWindow): Tray {
  const iconPath = path.join(__dirname, '..', 'build', 'icon.png');
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  const appTray = new Tray(icon);
  appTray.setToolTip('Local Notch (Ctrl+Shift+H to Show/Hide)');
  appTray.on('click', () => toggleWindowVisibility(win));
  appTray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Show / Hide (Ctrl+Shift+H)', click: () => toggleWindowVisibility(win) },
      {
        label: 'Snap to Top Center',
        click: () => {
          const [width] = win.getSize();
          const { x, y } = getTopCenterPosition(width);
          win.setPosition(x, y, true);
          win.showInactive();
        },
      },
      { type: 'separator' },
      { label: 'Quit Local Notch', click: () => app.quit() },
    ]),
  );
  return appTray;
}

app.whenReady().then(() => {
  registerIpcHandlers();
  mainWindow = createMainWindow();
  tray = createTray(mainWindow);
  registerShortcuts(mainWindow);
});

app.on('will-quit', () => {
  tray?.destroy();
  tray = null;
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
