// Developer check: npx electron scripts/selftest.js --no-sandbox --test-audio=<wav>. Not part of the app.
const { app } = require('electron');
const fs = require('fs'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(require('os').tmpdir(), 'qs-')));
const m = require('../main.js');
const out = process.env.OUT || require('os').tmpdir();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
let t0 = Date.now();
app.whenReady().then(async () => {
  await new Promise(r => setTimeout(r, 3500));
  const { control, overlay } = m.windows();
  const eval_ = (w, js) => w.webContents.executeJavaScript(js);
  t0 = Date.now();
  await eval_(control, "api.send('start', { surah: +process_surah })".replace('+process_surah', process.env.SURAH || '0'));
  let last = '', shots = 0;
  const end = Date.now() + (+process.env.SECONDS || 30) * 1000;
  while (Date.now() < end) {
    const s = await eval_(overlay, "[document.getElementById('title').textContent, document.getElementById('message').textContent, document.querySelector('.now')?.textContent || '', document.getElementById('words').textContent.length].join(' | ')");
    const b = overlay.getBounds();
    const key = s + ' | h=' + b.height + ' visible=' + overlay.isVisible();
    if (key !== last) { last = key; log(key); }
    if (shots === 0 && /36:4/.test(s) && /\S/.test(s.split(' | ')[2])) { shots++; fs.writeFileSync(path.join(out, 'overlay.png'), (await overlay.webContents.capturePage()).toPNG()); fs.writeFileSync(path.join(out, 'control.png'), (await control.webContents.capturePage()).toPNG()); }
    await new Promise(r => setTimeout(r, 150));
  }
  await eval_(overlay, "document.getElementById('words').style.fontSize='64px'");
  await new Promise(r => setTimeout(r, 800));
  log('after bigger text height', overlay.getBounds().height);
  await eval_(control, "api.send('stop')");
  await new Promise(r => setTimeout(r, 800));
  log('after stop visible', overlay.isVisible(), JSON.stringify(await eval_(control, "document.getElementById('where').textContent")));
  app.quit();
});
