import init, { Package, encodeRecipes } from '../wasm/grkit_wasm.js';
import wasmUrl from '../wasm/grkit_wasm_bg.wasm?url';

const DATA_ROOT = 'https://grkit.app/v/1.7.2/';
interface BuildRequest {
  camera: 'gr3' | 'gr3x' | 'gr4';
  targets: string[];
  modules: string[];
  effects: ArrayBuffer[];
  recipes: unknown[];
}
let initialized: Promise<unknown> | undefined;

async function fetchBytes(path: string): Promise<Uint8Array> {
  const response = await fetch(`${DATA_ROOT}${path}`, { cache: 'force-cache' });
  if (!response.ok) throw new Error(`GRKit release asset unavailable (${response.status}): ${path}`);
  return new Uint8Array(await response.arrayBuffer());
}

self.onmessage = async ({ data }: MessageEvent<BuildRequest>) => {
  let builder: InstanceType<typeof Package> | undefined;
  try {
    initialized ??= init({ module_or_path: wasmUrl });
    await initialized;
    if (!data.targets.length) throw new Error('No supported runtime builds were selected.');
    self.postMessage({ kind: 'package-progress', stage: 'Downloading verified runtime manifests…', percent: 3 });
    const manifests = await Promise.all(data.targets.map((target) => fetchBytes(`runtime/${target}/build.json`)));
    builder = new Package(manifests[0]!);
    builder.setCamera(data.camera);
    builder.setLanguage('en');
    const guide = await fetchBytes(`guides/${data.camera}/en.pdf`);
    builder.setGuide(guide);
    for (const manifest of manifests.slice(1)) builder.addBuild(manifest);

    let completedRuntimes = 0;
    const runtimeTasks = data.targets.map(async (target, index) => {
      const paths = builder!.runtimePaths(index);
      self.postMessage({ kind: 'package-progress', stage: `Downloading runtime ${target}…`, percent: 8 + Math.floor(completedRuntimes / data.targets.length * 55) });
      const files = await Promise.all(paths.map((path) => fetchBytes(`runtime/${target}/sd/${path}`)));
      for (let fileIndex = 0; fileIndex < paths.length; fileIndex += 1) {
        builder!.addRuntimeFile(index, paths[fileIndex]!, files[fileIndex]!);
      }
      completedRuntimes += 1;
      self.postMessage({ kind: 'package-progress', stage: `Verified runtime ${target}.`, percent: 8 + Math.floor(completedRuntimes / data.targets.length * 55) });
    });
    await Promise.all(runtimeTasks);

    for (let index = 0; index < data.modules.length; index += 1) {
      const id = data.modules[index]!;
      self.postMessage({ kind: 'package-progress', stage: `Adding ${id} module…`, percent: 65 + Math.floor(index / Math.max(1, data.modules.length) * 15) });
      const bytes = await fetchBytes(`modules/${id}.GRM`);
      const actualId = builder.addModule(bytes);
      if (actualId !== id) throw new Error(`Module ID mismatch: expected ${id}, received ${actualId}.`);
    }

    for (let index = 0; index < data.effects.length; index += 1) {
      builder.addEffect(new Uint8Array(data.effects[index]!));
    }
    if (data.recipes.length) {
      const recipeBytes = encodeRecipes(JSON.stringify(data.recipes));
      builder.setRecipes(recipeBytes);
    }

    self.postMessage({ kind: 'package-progress', stage: 'Verifying files and assembling GR Studio package…', percent: 88 });
    const zip = builder.build();
    self.postMessage({ kind: 'package-result', bytes: zip }, { transfer: [zip.buffer] });
  } catch (error) {
    self.postMessage({ kind: 'error', message: error instanceof Error ? error.message : 'Could not build the camera package.' });
  } finally {
    builder?.free();
  }
};
