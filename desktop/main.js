// The app: three windows (controls, subtitles, and a hidden one that listens) and the plumbing between them.
const { app, BrowserWindow, ipcMain, session, desktopCapturer, protocol, screen, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const testAudio = (process.argv.find(a => a.startsWith('--test-audio=')) || '').slice(13);
const DEFAULT_STYLE = { size: 34, active: '#ffd54a', text: '#ffffff', bg: '#10151c', opacity: 92, showNext: true };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream', '.wav': 'audio/wav' };

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

let settings = { style: DEFAULT_STYLE, surah: 0, overlay: null };
let settingsFile, control, overlay, engine, state = { status: 'idle' }, engineReady = null;

function load() {
  try { settings = { ...settings, ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }; } catch { /* first run */ }
  settings.style = { ...DEFAULT_STYLE, ...settings.style };
}
const save = () => fs.promises.writeFile(settingsFile, JSON.stringify(settings)).catch(() => {});
const windows = () => [control, overlay].filter(w => w && !w.isDestroyed());
const tell = (channel, data) => windows().forEach(w => w.webContents.send(channel, data));

// app://app/<folder>/<file> serves only the app's own folders, with the headers the model engine needs.
function serve() {
  const allowed = ['ui', 'engine', 'fonts'];
  protocol.handle('app', async request => {
    const rel = decodeURIComponent(new URL(request.url).pathname);
    const file = rel === '/test.wav' && testAudio ? testAudio : path.join(__dirname, rel);
    const top = path.relative(__dirname, file).split(path.sep)[0];
    if (file !== testAudio && (!allowed.includes(top) || path.relative(__dirname, file).startsWith('..')))
      return new Response('Not found', { status: 404 });
    try {
      return new Response(await fs.promises.readFile(file), { headers: {
        'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
        'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin' } });
    } catch { return new Response('Not found', { status: 404 }); }
  });
}

const page = name => `app://app/ui/${name}.html`;
const prefs = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false };

function makeControl() {
  control = new BrowserWindow({ width: 380, height: 720, resizable: false, maximizable: false, title: 'Quran Subtitles',
    backgroundColor: '#f7f5ef', autoHideMenuBar: true, icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: prefs });
  control.loadURL(page('control'));
  control.on('closed', () => app.quit());
}

function makeOverlay() {
  const area = screen.getPrimaryDisplay().workArea;
  const saved = settings.overlay;
  const width = Math.min(saved?.width || 900, area.width);
  const bounds = { width, height: 200, x: Math.round(area.x + (area.width - width) / 2), y: Math.round(area.y + area.height - 260) };
  if (saved && screen.getDisplayMatching({ x: saved.x, y: saved.bottom - 200, width, height: 200 }).bounds.width) {
    bounds.x = saved.x;
    bounds.y = saved.bottom - 200;
  }
  overlay = new BrowserWindow({ ...bounds, minWidth: 360, frame: false, transparent: true, hasShadow: false, alwaysOnTop: true,
    skipTaskbar: true, show: false, resizable: true, fullscreenable: false, backgroundColor: '#00000000', webPreferences: prefs });
  overlay.setAlwaysOnTop(true, 'screen-saver');   // above full-screen programs too
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.loadURL(page('overlay'));
  const remember = () => {
    const b = overlay.getBounds();
    settings.overlay = { x: b.x, bottom: b.y + b.height, width: b.width };
    save();
  };
  overlay.on('moved', remember);
  overlay.on('resized', remember);
}

function makeEngine() {
  engine = new BrowserWindow({ show: false, webPreferences: { ...prefs, backgroundThrottling: false } });
  engineReady = new Promise(resolve => engine.webContents.once('did-finish-load', resolve));
  engine.loadURL(page('engine'));
}

function setState(next) {
  state = next;
  tell('state', state);
}

async function start(surah) {
  settings.surah = surah;
  save();
  setState({ status: 'loading' });
  if (!overlay.isVisible()) overlay.showInactive();
  await engineReady;
  // The page asks for the computer's sound, which Chrome only allows after a user action.
  engine.webContents.executeJavaScript(`window.__start(${JSON.stringify({ passage: surah, test: !!testAudio })})`, true)
    .catch(e => setState({ status: 'error', message: e.message }));
}

async function stop() {
  await engine.webContents.executeJavaScript('window.__stop()', true).catch(() => {});
  setState({ status: 'idle' });
  overlay.hide();
}

ipcMain.handle('init', () => ({ style: settings.style, state, surah: settings.surah }));
ipcMain.on('start', (_e, { surah }) => start(surah));
ipcMain.on('stop', () => stop());
ipcMain.on('quit', () => app.quit());
ipcMain.on('state', (e, next) => { if (e.sender === engine?.webContents) setState(next); });
ipcMain.on('style', (_e, style) => {
  settings.style = { ...DEFAULT_STYLE, ...style };
  save();
  tell('style', settings.style);
});
// The subtitle page reports how tall its text is; the window follows, keeping its bottom edge in place.
ipcMain.on('size', (e, height) => {
  if (e.sender !== overlay?.webContents || !(height > 0)) return;
  const b = overlay.getBounds(), h = Math.round(Math.min(Math.max(height, 90), 800));
  if (h !== b.height) overlay.setBounds({ x: b.x, y: b.y + b.height - h, width: b.width, height: h });
});

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (control) { if (control.isMinimized()) control.restore(); control.focus(); } });

app.whenReady().then(() => {
  settingsFile = path.join(app.getPath('userData'), 'settings.json');
  load();
  Menu.setApplicationMenu(null);
  serve();
  const ours = url => url.startsWith('app://app/');
  session.defaultSession.setPermissionRequestHandler((wc, permission, done) => done(ours(wc.getURL()) && ['media', 'display-capture'].includes(permission)));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => !!wc && ours(wc.getURL()) && ['media', 'display-capture'].includes(permission));
  // "Listen to the computer": hand the page the system's sound (loopback works on Windows).
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    const [screenSource] = await desktopCapturer.getSources({ types: ['screen'] });
    callback({ video: screenSource, audio: 'loopback' });
  });
  makeEngine();
  makeOverlay();
  makeControl();
  app.on('window-all-closed', () => app.quit());
});

module.exports = { windows: () => ({ control, overlay, engine }), setState };
