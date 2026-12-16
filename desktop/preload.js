// The only bridge between the pages and the app. Pages cannot reach anything else.
const { contextBridge, ipcRenderer } = require('electron');
const TO_APP = ['start', 'stop', 'style', 'state', 'size', 'quit'];
const FROM_APP = ['state', 'style'];
contextBridge.exposeInMainWorld('api', {
  send: (channel, data) => TO_APP.includes(channel) && ipcRenderer.send(channel, data),
  on: (channel, fn) => FROM_APP.includes(channel) && ipcRenderer.on(channel, (_e, data) => fn(data)),
  init: () => ipcRenderer.invoke('init')
});
