// Hidden page: captures the tab's sound and runs the recognition model on this computer.
import { createTilawa } from '@tilawa/core/web';
import { memoryStorage } from '@tilawa/core';
import { follow } from '../../shared/follow.js';
import surahs from '../../shared/surahs.json';

let started = false;

chrome.runtime.onMessage.addListener(m => {
  if (m.target !== 'offscreen' || m.type !== 'start' || started) return;
  started = true;
  run(m).catch(e => send({ status: 'error', message: e.message }));
});

const send = state => chrome.runtime.sendMessage({ target: 'background', type: 'state', state });

async function run({ streamId, passage }) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } }
  });
  // Capturing a tab mutes it, so play it back for the listener.
  const speakers = new AudioContext();
  speakers.createMediaStreamSource(stream).connect(speakers.destination);
  await speakers.resume();

  const base = chrome.runtime.getURL('engine/');
  const [engine, reference] = await Promise.all([
    createTilawa({
      assetBase: base, wasmPaths: base + 'ort/', tier: 'lite', telemetry: false, providers: ['wasm'],
      threads: Math.min(4, Math.max(1, Math.floor(navigator.hardwareConcurrency / 2))), storage: memoryStorage()
    }),
    fetch(base + 'reference/ref-v3.json').then(r => r.json())
  ]);
  const words = new Map(reference.ayahs.map(a => [`${a.s}:${a.a}`, a.w]));
  const session = passage
    ? engine.startMemorization({ surah: passage, fromAyah: 1, toAyah: surahs[passage - 1].verses })
    : engine.startFreeRecitation();

  let state = { status: 'listening' }, sent = '', quiet = 0, waiting = 0;
  function publish() {
    const out = { ...state, silent: quiet > 8, slow: waiting > 30 };
    if (state.surah) {
      out.words = words.get(`${state.surah}:${state.ayah}`);
      out.next = words.get(`${state.surah}:${state.ayah + 1}`) || [];
    }
    const id = JSON.stringify(out);
    if (id !== sent) { sent = id; send(out); }
  }
  session.subscribe(e => { state = follow(state, e); publish(); });
  publish();

  const capture = new AudioContext({ sampleRate: 16000 });
  await capture.audioWorklet.addModule(chrome.runtime.getURL('tap.js'));
  const tap = new AudioWorkletNode(capture, 'tap');
  tap.port.onmessage = ({ data }) => {
    const loud = data.some(v => Math.abs(v) > 0.003);
    quiet = loud ? 0 : quiet + data.length / 16000;
    waiting++;
    session.pushAudio(data, 16000).then(() => { waiting--; publish(); }, e => send({ status: 'error', message: e.message }));
  };
  const mute = capture.createGain();
  mute.gain.value = 0;
  capture.createMediaStreamSource(stream).connect(tap).connect(mute).connect(capture.destination);
  await capture.resume();
  stream.getAudioTracks()[0].onended = () => send({ status: 'error', message: 'The tab stopped sharing its sound. Press Start again.' });
}
