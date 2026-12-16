const $ = id => document.getElementById(id);
const DEFAULTS = { size: 34, active: '#ffd54a', text: '#ffffff', bg: '#10151c', opacity: 92, showNext: true };
const THEMES = [
  { name: 'Night', bg: '#10151c', text: '#ffffff', active: '#ffd54a' },
  { name: 'Paper', bg: '#fdf8ec', text: '#1f2a24', active: '#a34a00' },
  { name: 'Green', bg: '#0f3d33', text: '#f4efe1', active: '#f5c451' },
  { name: 'High contrast', bg: '#000000', text: '#ffffff', active: '#00ff66' }
];
const COLORS = ['#ffd54a', '#4ade80', '#38bdf8', '#fb7185', '#a34a00'];
let style = { ...DEFAULTS }, now = { status: 'idle' };

function swatch(label, color, on, click, text = '') {
  const b = Object.assign(document.createElement('button'), { title: label, textContent: text, onclick: click });
  b.style.background = color;
  b.setAttribute('aria-label', label);
  b.setAttribute('aria-pressed', on);
  return b;
}

function save(change) {
  Object.assign(style, change);
  api.send('style', style);
  draw();
}

function draw() {
  for (const k of ['size', 'opacity', 'active']) $(k).value = style[k];
  $('showNext').checked = style.showNext;
  $('themes').replaceChildren(...THEMES.map(({ name, ...t }) => {
    const b = swatch(name, t.bg, style.bg === t.bg, () => save(t), 'ع');
    b.style.color = t.text;
    return b;
  }));
  $('colors').replaceChildren(...COLORS.map(c => swatch('Highlight ' + c, c, style.active === c, () => save({ active: c }))));
  const alpha = Math.round(style.opacity * 2.55).toString(16).padStart(2, '0');
  Object.assign($('preview').style, { background: style.bg + alpha, color: style.text, fontSize: Math.min(style.size, 34) + 'px' });
  $('preview').style.setProperty('--a', style.active);

  const running = now.status !== 'idle';
  const surah = now.surah && quranSurahs[now.surah - 1];
  $('ar').textContent = surah ? surah.ar : '﷽';
  const words = { loading: 'Getting ready…', listening: 'Listening…', searching: 'Finding your place…', error: 'Something went wrong' };
  $('where').textContent = !running ? 'Not listening'
    : now.silent ? 'No sound from this computer yet'
    : surah ? `${surah.name} · verse ${now.ayah}${now.status === 'searching' ? ' (finding…)' : ''}` : words[now.status] || 'Listening…';
  $('main').textContent = running ? 'Stop' : 'Start listening';
  $('main').classList.toggle('stop', running);
  $('error').textContent = now.status === 'error' ? now.message : '';
}

$('main').onclick = () => (now.status === 'idle' ? api.send('start', { surah: +$('surah').value }) : api.send('stop'));
$('surah').append(...quranSurahs.map((s, i) => new Option(`${i + 1}. ${s.name} - ${s.ar}`, i + 1)));
for (const k of ['size', 'opacity']) $(k).oninput = () => save({ [k]: +$(k).value });
$('active').oninput = () => save({ active: $('active').value });
$('showNext').onchange = () => save({ showNext: $('showNext').checked });
api.on('state', s => { now = s; draw(); });
api.on('style', s => { style = s; draw(); });
api.init().then(s => { style = s.style; now = s.state; $('surah').value = s.surah; draw(); });
