// Starts and stops the hidden listening page, and shares its results with every tab.
async function stop() {
  if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
  await chrome.storage.local.remove(['now', 'session']);
}

async function start({ streamId, tabId, passage, reciter }) {
  await stop();
  await chrome.storage.local.set({ session: { tabId, reciter }, now: { status: 'loading', reciter } });
  await chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['USER_MEDIA'],
    justification: 'Listen to the tab to follow the Quran recitation.'
  });
  await chrome.runtime.sendMessage({ target: 'offscreen', type: 'start', streamId, passage });
}

let queue = Promise.resolve();
chrome.runtime.onMessage.addListener((m, _sender, reply) => {
  if (m.target !== 'background') return;
  queue = queue.then(async () => {
    if (m.type === 'start') await start(m);
    else if (m.type === 'stop') await stop();
    else if (m.type === 'state') {
      const { session } = await chrome.storage.local.get('session');
      if (session) await chrome.storage.local.set({ now: { ...m.state, reciter: session.reciter } });
    }
  }).then(() => reply({ ok: true }), e => reply({ error: e.message }));
  return true;
});

chrome.tabs.onRemoved.addListener(async id => {
  const { session } = await chrome.storage.local.get('session');
  if (session?.tabId === id) stop();
});
chrome.runtime.onStartup.addListener(() => chrome.storage.local.remove(['now', 'session']));
// Tabs that were already open get the subtitles without a reload.
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.remove(['now', 'session']);
  for (const tab of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] }))
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['surahs.js', 'content.js'] }).catch(() => {});
});
