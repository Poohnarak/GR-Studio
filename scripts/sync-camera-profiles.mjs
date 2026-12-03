import { mkdir, writeFile } from 'node:fs/promises';

const version = '1.7.2';
const targets = ['gr3-2.10', 'gr3-2.21', 'gr4-1.11', 'gr4-1.20', 'gr4-1.20-0528', 'gr4-1.21'];
const output = new URL('../studio/public/camera-profiles/', import.meta.url);
await mkdir(output, { recursive: true });

for (const target of targets) {
  const sourceCatalog = `https://grkit.app/v/${version}/effects/${target}/catalog.json`;
  const response = await fetch(sourceCatalog);
  if (!response.ok) throw new Error(`${target}: upstream returned HTTP ${response.status}`);
  const catalog = await response.json();
  if (catalog.schema !== 'grkit-site-effects-v1' || catalog.target !== target || !Array.isArray(catalog.base_gamma) || catalog.base_gamma.length !== 256 || !catalog.base_gamma.every((value) => Number.isInteger(value) && value >= 0 && value <= 16384)) {
    throw new Error(`${target}: upstream camera profile failed validation`);
  }
  const profile = {
    schema: 'gr-studio-camera-profile-v1',
    target,
    grkitVersion: version,
    source: 'https://github.com/ahonn/GRKit',
    sourceCatalog,
    base_gamma: catalog.base_gamma,
  };
  await writeFile(new URL(`${target}.json`, output), `${JSON.stringify(profile, null, 2)}\n`);
  process.stdout.write(`Synced ${target}\n`);
}
