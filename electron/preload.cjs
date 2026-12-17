const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('tgwDesktop', {
  platform: process.platform,
  isElectron: true,
});
