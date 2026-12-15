const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { loadSettings, saveSettings, protectSecret, revealSecret } = require('./storage');
const { checkGitHub } = require('./services/github');
const { checkHandler } = require('./services/handler');
const { checkLocalFolder } = require('./services/local-target');
const { speakWindows } = require('./services/voice');
const { appendActivity, readActivity } = require('./storage/activity');

let mainWindow;
let profileDir;

function resolveProfileDir() {
  if (process.env.CLOUD_AGENT_PROFILE_DIR) return path.resolve(process.env.CLOUD_AGENT_PROFILE_DIR);
  const identity = app.isPackaged ? path.dirname(process.execPath) : app.getPath('userData');
  const profileId = crypto.createHash('sha256').update(path.resolve(identity).toLowerCase()).digest('hex').slice(0, 20);
  return path.join(app.getPath('appData'), 'Cloud Agent API', 'profiles', profileId);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 690,
    minWidth: 820,
    minHeight: 620,
    frame: false,
    resizable: true,
    show: false,
    backgroundColor: '#111827',
    title: 'Cloud Agent API',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });
}

function broadcast(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload);
}

function safeSettingsView(settings) {
  return {
    repository: settings.repository || '',
    mode: settings.mode || 'hosting',
    handlerUrl: settings.handlerUrl || '',
    localFolder: settings.localFolder || '',
    githubTokenSaved: Boolean(settings.githubToken),
    handlerKeySaved: Boolean(settings.handlerKey),
    pollingSeconds: settings.pollingSeconds || 10,
    voiceEnabled: settings.voiceEnabled !== false
  };
}

app.whenReady().then(() => {
  profileDir = resolveProfileDir();
  fs.mkdirSync(profileDir, { recursive: true });
  app.setPath('userData', profileDir);
  createWindow();
});

ipcMain.handle('app:get-state', async () => {
  const settings = loadSettings(profileDir);
  return {
    settings: safeSettingsView(settings),
    activity: readActivity(profileDir, 10),
    profileDir
  };
});

ipcMain.handle('window:minimize', () => mainWindow?.minimize());
ipcMain.handle('window:close', () => mainWindow?.close());

ipcMain.handle('settings:save', async (_event, input) => {
  const previous = loadSettings(profileDir);
  const next = {
    ...previous,
    repository: String(input.repository || '').trim(),
    mode: input.mode === 'local' ? 'local' : 'hosting',
    handlerUrl: String(input.handlerUrl || '').trim(),
    localFolder: String(input.localFolder || '').trim(),
    pollingSeconds: Math.max(5, Math.min(300, Number(input.pollingSeconds) || 10)),
    voiceEnabled: input.voiceEnabled !== false,
    githubToken: input.githubToken ? protectSecret(input.githubToken) : previous.githubToken || '',
    handlerKey: input.handlerKey ? protectSecret(input.handlerKey) : previous.handlerKey || ''
  };
  saveSettings(profileDir, next);
  return safeSettingsView(next);
});

ipcMain.handle('folder:choose', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Выберите папку для синхронизации',
    properties: ['openDirectory', 'createDirectory']
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('connection:github', async () => {
  const settings = loadSettings(profileDir);
  const token = revealSecret(settings.githubToken);
  const result = await checkGitHub(settings.repository, token);
  appendActivity(profileDir, {
    type: result.ok ? 'success' : 'error',
    message: result.ok ? 'GitHub: подключение проверено' : `GitHub: ${result.message}`
  });
  broadcast('activity:updated', readActivity(profileDir, 10));
  return result;
});

ipcMain.handle('connection:local', async () => {
  const settings = loadSettings(profileDir);
  const result = checkLocalFolder(settings.localFolder);
  appendActivity(profileDir, {
    type: result.ok ? 'success' : 'error',
    message: result.ok ? 'Локальная папка: доступна для записи' : `Локальная папка: ${result.message}`
  });
  broadcast('activity:updated', readActivity(profileDir, 10));
  return result;
});

ipcMain.handle('connection:handler', async () => {
  const settings = loadSettings(profileDir);
  if (settings.mode !== 'hosting') return { ok: true, message: 'Локальный режим: хостинг не используется.' };
  const key = revealSecret(settings.handlerKey);
  const result = await checkHandler(settings.handlerUrl, key);
  appendActivity(profileDir, {
    type: result.ok ? 'success' : 'error',
    message: result.ok ? 'Хостинг: обработчик доступен' : `Хостинг: ${result.message}`
  });
  broadcast('activity:updated', readActivity(profileDir, 10));
  return result;
});

ipcMain.handle('handlers:open-folder', async () => {
  const handlersDir = path.resolve(__dirname, '../../handlers');
  await shell.openPath(handlersDir);
  return handlersDir;
});

ipcMain.handle('handlers:download', async () => {
  const archive = path.resolve(__dirname, '../../handlers/cloud-agent-handlers.zip');
  if (!fs.existsSync(archive)) {
    return { ok: false, message: 'Архив обработчиков пока не собран. Сначала добавьте и проверьте исходные PHP-файлы в папке handlers.' };
  }
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Сохранить архив PHP-обработчиков',
    defaultPath: 'cloud-agent-handlers.zip',
    filters: [{ name: 'ZIP archive', extensions: ['zip'] }]
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  fs.copyFileSync(archive, result.filePath);
  return { ok: true, path: result.filePath };
});

ipcMain.handle('docs:open', async (_event, page) => {
  const allowed = ['USER_GUIDE.md', 'SECURITY.md', 'HANDLER_PROTOCOL.md'];
  if (!allowed.includes(page)) return false;
  const target = path.resolve(__dirname, '../../docs', page);
  await shell.openPath(target);
  return true;
});

ipcMain.handle('voice:test', async () => speakWindows('Проверка голосовых уведомлений Cloud Agent API.'));
ipcMain.handle('activity:list', () => readActivity(profileDir, 10));
