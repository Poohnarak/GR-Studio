import init, { decodeRecipes, encodeRecipes, guessInput, importLut, nativeLooks } from '../wasm/grkit_wasm.js';
import wasmUrl from '../wasm/grkit_wasm_bg.wasm?url';

interface BaseRequest { baseGamma: number[]; }
type Request =
  | { kind: 'encode-recipes'; recipes: unknown }
  | { kind: 'decode-recipes'; bytes: ArrayBuffer }
  | (BaseRequest & { kind: 'import-lut'; bytes: ArrayBuffer; fileName: string; name: string; input: string; id: string; keepSource: boolean })
  | (BaseRequest & { kind: 'native-looks'; bytes: ArrayBuffer });

let initialized: Promise<unknown> | undefined;

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    initialized ??= init({ module_or_path: wasmUrl });
    await initialized;
    if (data.kind === 'encode-recipes') {
      const bytes = encodeRecipes(JSON.stringify(data.recipes));
      self.postMessage({ kind: 'recipes-encoded', bytes }, { transfer: [bytes.buffer] });
      return;
    }
    if (data.kind === 'decode-recipes') {
      const recipes = JSON.parse(decodeRecipes(new Uint8Array(data.bytes)));
      self.postMessage({ kind: 'recipes-decoded', recipes });
      return;
    }
    const baseGamma = Uint16Array.from(data.baseGamma);
    const bytes = new Uint8Array(data.bytes);

    if (data.kind === 'import-lut') {
      const guessedInput = data.input === 'auto' ? guessInput(bytes, baseGamma) : data.input;
      const cover = JSON.stringify({ template: 'box', brand: 'GR STUDIO', name: 'CUSTOM LUT', number: '', band: true });
      let lastPercent = -1;
      const result = importLut(bytes, data.fileName, guessedInput, baseGamma, data.id, data.name, cover, (fraction) => {
        const percent = Math.floor(fraction * 100);
        if (percent !== lastPercent) {
          lastPercent = percent;
          self.postMessage({ kind: 'progress', percent });
        }
      });
      try {
        const payload = {
          kind: 'lut-result',
          id: data.id,
          name: data.name,
          sourceFile: data.fileName,
          input: guessedInput,
          grade: result.grade,
          warnings: result.warnings,
          definition: result.definition,
          blob: result.blob,
          preview: result.preview,
          icon: result.icon,
          ...(data.keepSource ? { sourceBytes: bytes } : {}),
        };
        const transfer: Transferable[] = [payload.blob.buffer, payload.preview.buffer, payload.icon.buffer];
        if (payload.sourceBytes) transfer.push(payload.sourceBytes.buffer);
        self.postMessage(payload, { transfer });
      } finally { result.free(); }
      return;
    }

    const native = nativeLooks(bytes, baseGamma);
    const looks = native.map((effect) => {
      try {
        return { id: effect.id, name: effect.name, version: effect.version, definition: effect.definition, blob: effect.blob, preview: effect.preview, icon: effect.icon, tone: effect.tone, monochrome: effect.monochrome };
      } finally { effect.free(); }
    });
    self.postMessage({ kind: 'native-result', looks }, { transfer: looks.flatMap((look) => [look.blob.buffer, look.preview.buffer, look.icon.buffer, look.tone.buffer]) });
  } catch (error) {
    self.postMessage({ kind: 'error', message: error instanceof Error ? error.message : 'GRKit could not process this file.' });
  }
};
