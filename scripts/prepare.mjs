// Gets everything the two apps need but the repository does not store:
// the Quran text, the model engine files, the font, the surah list, and the listening pages (bundled).
// Run:  npm install  &&  npm run prepare:assets
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => join(root, ...p);
const N = at('node_modules');
const copy = (from, to) => { mkdirSync(dirname(to), { recursive: true }); cpSync(from, to); };
const targets = ['extension', 'desktop'];

// 1. Surah names and verse counts.
const chapters = JSON.parse(readFileSync(join(N, 'quran-json/dist/chapters/index.json'), 'utf8'));
const surahs = chapters.map(c => ({ name: c.transliteration, ar: c.name, verses: c.total_verses }));
writeFileSync(at('shared/surahs.json'), JSON.stringify(surahs));
const globals = `globalThis.quranSurahs = ${JSON.stringify(surahs)};\n`;
writeFileSync(at('extension/surahs.js'), globals);
writeFileSync(at('desktop/ui/surahs.js'), globals);

// 2. The recognition model: committed in shared/models, checked against the engine's published checksum.
const registry = JSON.parse(readFileSync(join(N, '@tilawa/core/dist/models-v3.json'), 'utf8'));
const tier = registry.tiers.find(t => t.tier === 'lite');
const model = at('shared/models/tilawa-v3-lite-c16-l256-int8-1.onnx');
if (!existsSync(model)) {
  console.log('Downloading the model...');
  const r = await fetch('https://github.com/yazinsai/tilawa/releases/download/models-v3/tilawa-v3-lite-c16-l256-int8-1.onnx');
  if (!r.ok) throw new Error('Model download failed: ' + r.status);
  writeFileSync(model, Buffer.from(await r.arrayBuffer()));
}
const sum = createHash('sha256').update(readFileSync(model)).digest('hex');
if (sum !== tier.sha256) throw new Error(`Model checksum mismatch.\n expected ${tier.sha256}\n got      ${sum}`);

// 3. Engine files, Quran text and font, for both apps.
for (const t of targets) {
  copy(model, at(t, 'engine', tier.base, tier.manifest.file));
  copy(join(N, '@tilawa/core/assets/ref-v3.json'), at(t, 'engine/reference/ref-v3.json'));
  for (const f of ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'])
    copy(join(N, 'onnxruntime-web/dist', f), at(t, 'engine/ort', f));
  copy(join(N, '@fontsource/amiri-quran/files/amiri-quran-arabic-400-normal.woff2'), at(t, 'fonts/amiri-quran.woff2'));
  copy(join(N, '@fontsource/amiri-quran/LICENSE'), at(t, 'fonts/LICENSE.txt'));
}

// 4. The listening pages: the engine and our code in one file each.
const common = { bundle: true, format: 'esm', platform: 'browser', alias: { 'onnxruntime-web/all': 'onnxruntime-web/wasm' }, nodePaths: [N], logLevel: 'warning' };
await build({ ...common, entryPoints: [at('extension/src/offscreen.js')], outfile: at('extension/offscreen.js') });
await build({ ...common, entryPoints: [at('desktop/src/engine.js')], outfile: at('desktop/ui/engine.bundle.js') });
console.log('Ready. Extension: extension/   Desktop app: cd desktop && npm install && npm start');
