// Hidden page: listens to the computer's sound and runs the recognition model on this computer.
import { createTilawa } from '@tilawa/core/web';
import { memoryStorage } from '@tilawa/core';
import { follow } from '../../shared/follow.js';
import surahs from '../../shared/surahs.json';

const send = state => window.api.send('state', state);
const base = 'app://app/engine/';
let booting, run = null;

function boot() {
  booting ||= Promise.all([
    createTilawa({ assetBase: base, wasmPaths: base + 'ort/', tier: 'lite', telemetry: false, providers: ['wasm'], storage: memoryStorage(),
      threads: Math.min(4, Math.max(1, Math.floor(navigator.hardwareConcurrency / 2))) }),
    fetch(base + 'reference/ref-v3.json').then(r => r.json())
  ]);
  return booting;
}

async function sound(test) {
  if (test) {   // developer check: play a recording instead of the computer's sound
    const audio = new Audio('app://app/test.wav');
    const ctx = new AudioContext({ sampleRate: 16000 });
    await audio.play();
    return { ctx, node: ctx.createMediaElementSource(audio), stop: () => audio.pause() };
  }
  const stream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
  stream.getVideoTracks().forEach(t => t.stop());
  if (!stream.getAudioTracks().length) throw new Error('Could not listen to the computer\'s sound. This works on Windows.');
  const ctx = new AudioContext({ sampleRate: 16000 });
  return { ctx, node: ctx.createMediaStreamSource(stream), stop: () => stream.getTracks().forEach(t => t.stop()) };
}

window.__stop = async () => {
  const r = run;
  run = null;
  if (!r) return;
  r.source.stop();
  await r.source.ctx.close().catch(() => {});
  await r.session.end().catch(() => {});
};

window.__start = async ({ passage, test }) => {
  await window.__stop();
  const mine = {};
  run = mine;
  send({ status: 'loading' });
  const [engine, reference] = await boot();
  const words = new Map(reference.ayahs.map(a => [`${a.s}:${a.a}`, a.w]));
  const session = passage
    ? engine.startMemorization({ surah: passage, fromAyah: 1, toAyah: surahs[passage - 1].verses })
    : engine.startFreeRecitation();
  const source = await sound(test);
  if (run !== mine) { source.stop(); source.ctx.close(); return; }   // stopped while loading
  Object.assign(mine, { session, source });

  let state = { status: 'listening' }, sent = '', quiet = 0, waiting = 0;
  const publish = () => {
    if (run !== mine) return;
    const out = { ...state, silent: quiet > 8, slow: waiting > 30 };
    if (state.surah) {
      out.words = words.get(`${state.surah}:${state.ayah}`);
      out.next = words.get(`${state.surah}:${state.ayah + 1}`) || [];
    }
    const id = JSON.stringify(out);
    if (id !== sent) { sent = id; send(out); }
  };
  session.subscribe(e => { state = follow(state, e); publish(); });
  publish();

  await source.ctx.audioWorklet.addModule('app://app/ui/tap.js');
  const tap = new AudioWorkletNode(source.ctx, 'tap');
  tap.port.onmessage = ({ data }) => {
    if (run !== mine) return;
    quiet = data.some(v => Math.abs(v) > 0.003) ? 0 : quiet + data.length / 16000;
    waiting++;
    session.pushAudio(data, 16000).then(() => { waiting--; publish(); }, e => send({ status: 'error', message: e.message }));
  };
  const mute = source.ctx.createGain();
  mute.gain.value = 0;
  source.node.connect(tap).connect(mute).connect(source.ctx.destination);
  await source.ctx.resume();
};
