import { readFile } from 'node:fs/promises';
import init, { Package, encodeRecipes, effectLabel, importLut, packageFiles } from '../studio/src/wasm/grkit_wasm.js';

const wasm = await readFile(new URL('../studio/src/wasm/grkit_wasm_bg.wasm', import.meta.url));
await init({ module_or_path: wasm });
const root = 'https://grkit.app/v/1.7.2/';
async function bytes(path) {
  const response = await fetch(`${root}${path}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${path}`);
  return new Uint8Array(await response.arrayBuffer());
}
function effectCode(id) {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(id)) { hash ^= byte; hash = Math.imul(hash, 0x01000193) >>> 0; }
  return hash & 0x7fff;
}
function identityCube() {
  const lines = ['TITLE "GR Studio package smoke test"', 'LUT_3D_SIZE 2', 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1'];
  for (const b of [0, 1]) for (const g of [0, 1]) for (const r of [0, 1]) lines.push(`${r} ${g} ${b}`);
  return new TextEncoder().encode(lines.join('\n'));
}
const target = 'gr4-1.21';
const profile = JSON.parse(await readFile(new URL(`../studio/public/camera-profiles/${target}.json`, import.meta.url), 'utf8'));
const effectId = 'lut-smoke-test';
const imported = importLut(identityCube(), 'smoke-test.cube', 'standard', Uint16Array.from(profile.base_gamma), effectId, 'Smoke Test', JSON.stringify({ template: 'box', brand: 'GR STUDIO', name: 'SMOKE TEST', number: '01', band: true }), () => {});
let label;
let builder;
try {
  label = effectLabel(imported.blob);
  const targets = ['gr4-1.11', 'gr4-1.20', 'gr4-1.20-0528', 'gr4-1.21'];
  const manifests = await Promise.all(targets.map((item) => bytes(`runtime/${item}/build.json`)));
  builder = new Package(manifests[0]);
  builder.setCamera('gr4');
  builder.setLanguage('en');
  builder.setGuide(await bytes('guides/gr4/en.pdf'));
  for (const manifest of manifests.slice(1)) builder.addBuild(manifest);
  for (let index = 0; index < targets.length; index += 1) {
    const paths = builder.runtimePaths(index);
    const files = await Promise.all(paths.map((path) => bytes(`runtime/${targets[index]}/sd/${path}`)));
    for (let file = 0; file < paths.length; file += 1) builder.addRuntimeFile(index, paths[file], files[file]);
  }
  for (const module of ['RECIPES', 'FILMLOOK', 'FRAMING', 'CROP', 'GUIDES', 'DATE', 'GLOW', 'BORDER', 'GRAIN']) {
    const actual = builder.addModule(await bytes(`modules/${module}.GRM`));
    if (actual !== module) throw new Error(`Expected ${module}, received ${actual}`);
  }
  builder.addEffect(imported.blob);
  const recipe = { name: 'Smoke Test', family: 'gr4', look: { kind: 'effect', code: effectCode(effectId), adjustments: Array(9).fill(0), keepColor: 0 }, grain: null, grainStyle: null, glow: null, border: null, whiteBalance: null, corrections: [null, null, null, null], exposure: { compensation: null, isoLimit: null, metering: null, nd: null }, enabled: true, hidden: false, number: 0, id: 1 };
  builder.setRecipes(encodeRecipes(JSON.stringify([recipe])));
  const zip = builder.build();
  const card = packageFiles(zip);
  try {
    const paths = card.map((file) => file.path);
    if (!paths.some((path) => path.toUpperCase().endsWith('RECIPES.BIN'))) throw new Error('Recipe binary was not packaged.');
    if (!paths.some((path) => path.toUpperCase().endsWith('.GRF'))) throw new Error('Compiled effect was not packaged.');
    console.log(JSON.stringify({ result: 'PASS', camera: 'GR IV', zipBytes: zip.length, cardFiles: paths.length, effect: label.name, includesRecipeLibrary: true, includesCompiledEffect: true }, null, 2));
  } finally { for (const file of card) file.free(); }
} finally { label?.free(); builder?.free(); imported.free(); }
