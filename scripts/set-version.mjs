// Used by the release workflow: node scripts/set-version.mjs 1.2.3
import { readFileSync, writeFileSync } from 'node:fs';
const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw new Error('Give a version like 1.2.3');
for (const file of ['package.json', 'desktop/package.json', 'extension/manifest.json']) {
  const json = JSON.parse(readFileSync(file, 'utf8'));
  json.version = version;
  writeFileSync(file, JSON.stringify(json, null, 2) + '\n');
}
console.log('Version set to', version);
