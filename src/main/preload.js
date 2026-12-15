const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cloudAgent', {
  getState: () => ipcRenderer.invoke('app:get-state'),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  close: () => ipcRenderer.invoke('window:close'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  chooseFolder: () => ipcRenderer.invoke('folder:choose'),
  checkGitHub: () => ipcRenderer.invoke('connection:github'),
  checkHandler: () => ipcRenderer.invoke('connection:handler'),
  checkLocalFolder: () => ipcRenderer.invoke('connection:local'),
  downloadHandlers: () => ipcRenderer.invoke('handlers:download'),
  openHandlersFolder: () => ipcRenderer.invoke('handlers:open-folder'),
  openDocs: (page) => ipcRenderer.invoke('docs:open', page),
  getActivity: () => ipcRenderer.invoke('activity:list'),
  testVoice: () => ipcRenderer.invoke('voice:test'),
  onActivity: (callback) => {
    const listener = (_event, rows) => callback(rows);
    ipcRenderer.on('activity:updated', listener);
    return () => ipcRenderer.removeListener('activity:updated', listener);
  }
});
