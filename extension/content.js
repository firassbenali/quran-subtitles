// The subtitle card shown on every page.
(() => {
  // Run once per tab. A copy left over from before an extension reload no longer counts.
  if (window !== window.top || globalThis.quranSubtitlesRunning?.()) return;
  globalThis.quranSubtitlesRunning = () => !!chrome.runtime?.id;
  document.getElementById('quran-subtitles')?.remove();
  const DEFAULTS = { size: 34, active: '#ffd54a', text: '#ffffff', bg: '#10151c', opacity: 92, showNext: true, hidden: false };
  let style = { ...DEFAULTS }, now = null, host, root, floating = null, font, shown = '';
  const $ = id => root.getElementById(id);
  const alive = () => !!chrome.runtime?.id;

  async function loadFont(win) {
    try {
      font ||= fetch(chrome.runtime.getURL('fonts/amiri-quran.woff2')).then(r => r.arrayBuffer());
      const face = new win.FontFace('QuranSubtitles', (await font).slice(0));
      win.document.fonts.add(await face.load());
    } catch { /* the system Arabic font is used instead */ }
  }

  function build() {
    host = document.createElement('div');
    host.id = 'quran-subtitles';
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;left:50%;bottom:6%;transform:translateX(-50%);width:min(880px,94vw)';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      #card{border-radius:18px;padding:10px 18px 14px;cursor:move;user-select:none;box-shadow:0 10px 34px #0005;
        font-family:system-ui,sans-serif;color:var(--text);background:var(--card)}
      header{display:flex;align-items:center;gap:10px;font-size:12px;direction:ltr}
      #title{font-weight:600;flex:1}#who{opacity:.6}
      button{border:0;background:none;color:inherit;font-size:15px;cursor:pointer;opacity:.6;padding:2px 6px;border-radius:6px}
      button:hover{opacity:1;background:#8883}
      #words,#next{direction:rtl;text-align:center;font-family:QuranSubtitles,"Amiri Quran","Traditional Arabic",serif;line-height:2.1}
      #words{font-size:var(--size);max-height:6.4em;overflow:hidden;position:relative}
      #next{font-size:calc(var(--size) * .68);opacity:.38;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      span{display:inline-block;padding:0 .14em;border-radius:.3em;transition:color .18s,background-color .18s,opacity .18s}
      .done{color:var(--active);opacity:.55}
      .now{color:var(--active);background:color-mix(in srgb,var(--active) 20%,transparent)}
      #message{text-align:center;font-size:14px;padding:6px 0 2px}
    </style><div id="card"><header><div id="title"></div><div id="who"></div>
      <button id="float" title="Keep above other programs">⧉</button><button id="close" title="Hide">✕</button></header>
      <div id="words"></div><div id="next"></div><div id="message"></div></div>`;
    $('float').hidden = !('documentPictureInPicture' in window);
    $('float').onclick = float;
    $('close').onclick = () => alive() && chrome.storage.local.set({ style: { ...style, hidden: true } });
    const card = $('card');
    card.addEventListener('pointerdown', e => {
      if (floating || e.target.closest('button')) return;
      const r = host.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      card.setPointerCapture(e.pointerId);
      card.onpointermove = m => Object.assign(host.style, { left: m.clientX - dx + 'px', top: m.clientY - dy + 'px', bottom: 'auto', transform: 'none' });
      card.onpointerup = () => (card.onpointermove = null);
    });
    document.documentElement.append(host);
    loadFont(window);
  }

  async function float() {
    const win = await documentPictureInPicture.requestWindow({ width: 760, height: 250 });
    const position = host.style.cssText;
    floating = win;
    chrome.storage.local.set({ floating: true });
    win.document.body.style.margin = '0';
    host.style.cssText = 'display:block';
    $('float').hidden = true;
    win.document.body.append(host);
    loadFont(win);
    // If Chrome only allows resizing after a click, the next click inside the window fits it.
    win.addEventListener('pointerdown', fit);
    win.addEventListener('pagehide', () => {
      floating = null;
      chrome.storage.local.set({ floating: false });
      host.style.cssText = position;
      $('float').hidden = false;
      document.documentElement.append(host);
      render();
    });
    render();
  }

  // A floating window cannot be see-through, so it is sized to the card instead.
  function fit() {
    const win = floating;
    if (!win || !host) return;
    win.requestAnimationFrame(() => {
      const wanted = Math.ceil($('card').getBoundingClientRect().height);
      if (Math.abs(win.innerHeight - wanted) < 3) return;
      try { win.resizeTo(win.outerWidth, wanted + win.outerHeight - win.innerHeight); } catch { /* keeps its size */ }
    });
  }

  function message() {
    if (now.status === 'error') return now.message;
    if (now.status === 'loading') return 'Getting ready…';
    if (now.silent) return 'I hear no sound from the tab.';
    if (now.slow) return 'This computer is falling behind.';
    if (now.status === 'searching') return 'Finding your place…';
    if (now.status === 'listening') return 'Listening…';
    return '';
  }

  // End-of-verse sign holding the number in Arabic digits.
  const verseNumber = n => '\u06DD' + n.toLocaleString('ar-EG', { useGrouping: false });

  function render() {
    if (!now || style.hidden) { if (host) host.style.display = 'none'; return; }
    if (!host) build();
    host.style.display = 'block';
    const full = document.fullscreenElement;
    const parent = full && full.tagName !== 'VIDEO' ? full : document.documentElement;
    if (!floating && host.parentNode !== parent) parent.append(host);
    if (floating) floating.document.body.style.background = style.bg;
    const alpha = Math.round(style.opacity * 2.55).toString(16).padStart(2, '0');
    const card = $('card').style;
    card.setProperty('--card', style.bg + (floating ? 'ff' : alpha));
    card.setProperty('--text', style.text);
    card.setProperty('--active', style.active);
    card.setProperty('--size', style.size + 'px');
    const surah = now.surah && globalThis.quranSurahs?.[now.surah - 1];
    $('title').textContent = surah ? `${surah.ar} · ${surah.name} ${now.surah}:${now.ayah}` : now.surah ? `${now.surah}:${now.ayah}` : 'Quran Subtitles';
    $('who').textContent = now.reciter || '';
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
    fit();
  }

  chrome.storage.onChanged.addListener(c => {
    if (c.style) style = { ...DEFAULTS, ...c.style.newValue };
    if (c.now) now = c.now.newValue;
    if (c.style || c.now) render();
  });
  chrome.storage.local.get(['style', 'now']).then(s => { style = { ...DEFAULTS, ...s.style }; now = s.now; render(); });
  document.addEventListener('fullscreenchange', render);
})();
