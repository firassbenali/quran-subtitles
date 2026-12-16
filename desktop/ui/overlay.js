const $ = id => document.getElementById(id);
let style, now = { status: 'loading' }, shown = '';

// End-of-verse sign holding the number in Arabic digits.
const verseNumber = n => '۝' + n.toLocaleString('ar-EG', { useGrouping: false });

function message() {
  if (now.status === 'error') return now.message;
  if (now.status === 'loading') return 'Getting ready…';
  if (now.silent) return 'I hear no sound from this computer.';
  if (now.slow) return 'This computer is falling behind.';
  if (now.status === 'searching') return 'Finding your place…';
  if (now.status === 'listening') return 'Listening…';
  return '';
}

function render() {
  if (!style) return;
  const alpha = Math.round(style.opacity * 2.55).toString(16).padStart(2, '0');
  const card = $('card').style;
  card.setProperty('--card', style.bg + alpha);
  card.setProperty('--text', style.text);
  card.setProperty('--active', style.active);
  card.setProperty('--size', style.size + 'px');
  const surah = now.surah && quranSurahs[now.surah - 1];
  $('title').textContent = surah ? `${surah.ar} · ${surah.name} ${now.surah}:${now.ayah}` : 'Quran Subtitles';
  $('message').textContent = message();
  const list = now.words || [], words = $('words');
  const id = list.length ? `${now.surah}:${now.ayah}` : '';
  if (id !== shown) {
    shown = id;
    const texts = list.length ? [...list, verseNumber(now.ayah)] : [];
    words.replaceChildren(...texts.flatMap(w => [Object.assign(document.createElement('span'), { textContent: w }), ' ']));
  }
  [...words.children].forEach((e, i) => (e.className = i < now.word - 1 ? 'done' : i === now.word - 1 ? 'now' : ''));
  const active = words.querySelector('.now');
  if (active) words.scrollTop = active.offsetTop - words.clientHeight / 3;
  $('next').textContent = style.showNext && now.next?.length ? `${now.next.join(' ')} ${verseNumber(now.ayah + 1)}` : '';
}

$('close').onclick = () => api.send('stop');
api.on('state', s => { now = s; render(); });
api.on('style', s => { style = s; render(); });
api.init().then(s => { style = s.style; now = s.state; render(); });
// The window follows the height of the text.
new ResizeObserver(() => api.send('size', $('wrap').offsetHeight)).observe($('wrap'));
