const $ = id => document.getElementById(id);
const DEFAULTS = { size: 34, active: '#ffd54a', text: '#ffffff', bg: '#10151c', opacity: 92, showNext: true, hidden: false };
const THEMES = [
  { name: 'Night', bg: '#10151c', text: '#ffffff', active: '#ffd54a' },
  { name: 'Paper', bg: '#fdf8ec', text: '#1f2a24', active: '#a34a00' },
  { name: 'Green', bg: '#0f3d33', text: '#f4efe1', active: '#f5c451' },
  { name: 'High contrast', bg: '#000000', text: '#ffffff', active: '#00ff66' }
];
const COLORS = ['#ffd54a', '#4ade80', '#38bdf8', '#fb7185', '#a34a00'];
let style, now, session, tab, floating = false;

function swatch(label, color, on, click, text = '') {
  const b = Object.assign(document.createElement('button'), { title: label, textContent: text, onclick: click });
  b.style.background = color;
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-pressed', on);
  return b;
}

function save(change) {
  Object.assign(style, change);
  chrome.storage.local.set({ style });
  draw();
}

function draw() {
  for (const k of ['size', 'opacity', 'active']) $(k).value = style[k];
  $('showNext').checked = style.showNext;
  $('opacity').disabled = floating;
  $('solid').hidden = !floating;
  $('themes').replaceChildren(...THEMES.map(({ name, ...t }) => {
    const b = swatch(name, t.bg, style.bg === t.bg, () => save(t), 'ع');
    b.style.color = t.text;
    return b;
  }));
  $('colors').replaceChildren(...COLORS.map(c => swatch('Highlight ' + c, c, style.active === c, () => save({ active: c }))));
  Object.assign($('preview').style, { background: style.bg, color: style.text, fontSize: Math.min(style.size, 34) + 'px' });
  $('preview').style.setProperty('--a', style.active);

  const surah = now?.surah && quranSurahs[now.surah - 1];
  $('ar').textContent = surah ? surah.ar : '﷽';
  const words = { loading: 'Getting ready…', listening: 'Listening…', searching: 'Finding your place…', error: 'Something went wrong' };
  $('where').textContent = !session ? 'Not listening'
    : now?.silent ? 'No sound from the tab yet'
    : surah ? `${surah.name} · verse ${now.ayah}${now.status === 'searching' ? ' (finding…)' : ''}` : words[now?.status] || 'Listening…';
  $('who').textContent = session ? (session.reciter ? `Reciter (from the title): ${session.reciter}` : 'Reciter not named in the title') : '';
  $('main').textContent = session ? 'Stop' : 'Start listening';
  $('main').classList.toggle('stop', !!session);
  if (now?.status === 'error') $('error').textContent = now.message;
}

const tell = async m => {
  const r = await chrome.runtime.sendMessage({ target: 'background', ...m });
  if (r?.error) throw new Error(r.error);
};

$('main').onclick = async () => {
  $('error').textContent = '';
  $('main').disabled = true;
  try {
    if (session) await tell({ type: 'stop' });
    else {
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
      save({ hidden: false });
      await tell({ type: 'start', streamId, tabId: tab.id, passage: +$('surah').value, reciter: findReciter(tab.title || '') });
    }
  } catch (e) {
    $('error').textContent = /cannot be captured|chrome/i.test(e.message)
      ? 'Chrome does not allow listening to this page. Open your recitation in a normal website tab.' : e.message;
  }
  $('main').disabled = false;
};

$('surah').append(...quranSurahs.map((s, i) => new Option(`${i + 1}. ${s.name} - ${s.ar}`, i + 1)));
for (const k of ['size', 'opacity']) $(k).oninput = () => save({ [k]: +$(k).value });
$('active').oninput = () => save({ active: $('active').value });
$('showNext').onchange = () => save({ showNext: $('showNext').checked });

(async () => {
  const stored = await chrome.storage.local.get(['style', 'now', 'session', 'floating']);
  ({ now, session, floating } = stored);
  floating = !!floating;
  style = { ...DEFAULTS, ...stored.style };
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const guess = findSurah(tab?.title || '');
  if (guess && !session) {
    const hint = $('hint');
    hint.hidden = false;
    hint.textContent = `The title says ${quranSurahs[guess - 1].name}. Use it for a quicker start`;
    hint.onclick = () => { $('surah').value = guess; hint.hidden = true; };
  }
  draw();
})();

chrome.storage.onChanged.addListener(c => {
  if (!style) return;
  if (c.now) now = c.now.newValue;
  if (c.session) session = c.session.newValue;
  if (c.floating) floating = !!c.floating.newValue;
  draw();
});
