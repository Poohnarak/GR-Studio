import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import init, { decodeRecipes, encodeRecipes, effectLabel, effectPreview, importLut } from '../src/wasm/grkit_wasm.js';

const wasm = await readFile(new URL('../src/wasm/grkit_wasm_bg.wasm', import.meta.url));
await init({ module_or_path: wasm });
const profile = JSON.parse(await readFile(new URL('../public/camera-profiles/gr4-1.21.json', import.meta.url), 'utf8'));

function identityCube() {
  const lines = ['TITLE "GR Studio identity test"', 'LUT_3D_SIZE 2', 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1'];
  for (const b of [0, 1]) for (const g of [0, 1]) for (const r of [0, 1]) lines.push(`${r} ${g} ${b}`);
  return new TextEncoder().encode(lines.join('\n'));
}

test('GRKit WASM compiles a user LUT into a valid GRF effect and preview', () => {
  const icon = JSON.stringify({ template: 'box', brand: 'GR STUDIO', name: 'TEST LUT', number: '01', band: true });
  const imported = importLut(identityCube(), 'identity-test.cube', 'standard', Uint16Array.from(profile.base_gamma), 'lut-engine-test', 'Engine Test', icon, () => {});
  try {
    assert.ok(imported.blob.length > 0);
    assert.equal(imported.preview.length, 33 * 33 * 33 * 3);
    assert.ok(['A', 'B', 'C', 'D'].includes(imported.grade));
    const label = effectLabel(imported.blob);
    try {
      assert.equal(label.id, 'lut-engine-test');
      assert.equal(label.name, 'Engine Test');
      assert.equal(label.icon.length, 40 * 40 * 4);
    } finally { label.free(); }
    const preview = effectPreview(imported.blob, Uint16Array.from(profile.base_gamma), new Uint16Array());
    assert.equal(preview.length, 33 * 33 * 33 * 3);
  } finally { imported.free(); }
});

test('camera profile bundle contains valid 256-value gamma tables', async () => {
  for (const target of ['gr3-2.10', 'gr3-2.21', 'gr4-1.11', 'gr4-1.20', 'gr4-1.20-0528', 'gr4-1.21']) {
    const data = JSON.parse(await readFile(new URL(`../public/camera-profiles/${target}.json`, import.meta.url), 'utf8'));
    assert.equal(data.target, target);
    assert.equal(data.base_gamma.length, 256);
    assert.ok(data.base_gamma.every((value) => Number.isInteger(value) && value >= 0 && value <= 16384));
  }
});


test('GRKit encodes and decodes a valid camera recipe library', () => {
  const recipe = { name: 'Studio Test', family: 'gr4', look: { kind: 'kept' }, grain: null, grainStyle: null, glow: null, border: null, whiteBalance: null, corrections: [null, null, null, null], exposure: { compensation: null, isoLimit: null, metering: null, nd: null }, enabled: true, hidden: false, number: 0, id: 1 };
  const bytes = encodeRecipes(JSON.stringify([recipe]));
  assert.equal(bytes.length, 96);
  const decoded = JSON.parse(decodeRecipes(bytes));
  assert.equal(decoded.length, 1);
  assert.equal(decoded[0].name, 'Studio Test');
  assert.equal(decoded[0].family, 'gr4');
  assert.deepEqual(decoded[0].look, { kind: 'kept' });
});
