import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { CAMERA_PROFILES, loadCameraProfile } from './profiles';
import { deleteStoredEffect, downloadEffect, downloadSource, listStoredEffects, saveStoredEffect } from './storage';
import type { StoredEffect } from './storage';

const INPUTS = [
  ['auto', 'Auto detect'], ['standard', 'Standard'], ['srgb', 'sRGB'], ['linear', 'Linear'],
  ['vlog', 'V-Log'], ['flog', 'F-Log'], ['flog2', 'F-Log2'], ['flog2c', 'F-Log2 C'],
] as const;
const MAX_LUT_BYTES = 128 * 1024 * 1024;
const MAX_FIRMWARE_BYTES = 256 * 1024 * 1024;

type EngineMessage =
  | { kind: 'progress'; percent: number }
  | { kind: 'error'; message: string }
  | { kind: 'lut-result'; id: string; name: string; sourceFile: string; input: string; grade: string; warnings: string[]; definition: string; blob: Uint8Array; preview: Uint8Array; icon: Uint8Array; sourceBytes?: Uint8Array }
  | { kind: 'native-result'; looks: Array<{ id: string; name: string; version: string; definition: string; blob: Uint8Array; preview: Uint8Array; icon: Uint8Array; tone: Uint16Array; monochrome: boolean }> };

function toArrayBuffer(bytes: Uint8Array | Uint16Array): ArrayBuffer {
  return bytes.slice().buffer as ArrayBuffer;
}

function makeEffectId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 13) || 'custom';
  return `lut-${slug}-${crypto.randomUUID().slice(0, 8)}`;
}

function displayName(fileName: string): string {
  const stem = fileName.replace(/\.[^.]+$/, '').replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').trim();
  return (stem || 'Custom LUT').slice(0, 16);
}

export default function EngineWorkspace() {
  const [target, setTarget] = useState('gr4-1.21');
  const [input, setInput] = useState('auto');
  const [keepSource, setKeepSource] = useState(true);
  const [effects, setEffects] = useState<StoredEffect[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [profileStatus, setProfileStatus] = useState('Loading camera profile…');
  const workerRef = useRef<Worker | null>(null);
  const lutInput = useRef<HTMLInputElement>(null);
  const firmwareInput = useRef<HTMLInputElement>(null);

  const currentProfile = useMemo(() => CAMERA_PROFILES.find((profile) => profile.target === target), [target]);

  useEffect(() => {
    let mounted = true;
    listStoredEffects().then((stored) => { if (mounted) setEffects(stored.sort((a, b) => b.createdAt.localeCompare(a.createdAt))); })
      .catch(() => { if (mounted) setError('Browser storage is unavailable. Use a modern browser with IndexedDB enabled.'); });
    return () => { mounted = false; workerRef.current?.terminate(); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setProfileStatus('Loading camera profile…');
    loadCameraProfile(target).then(() => { if (!cancelled) setProfileStatus('Camera profile ready'); })
      .catch((reason: unknown) => { if (!cancelled) setProfileStatus(reason instanceof Error ? reason.message : 'Camera profile unavailable'); });
    return () => { cancelled = true; };
  }, [target]);

  function startWorker(onResult: (data: EngineMessage) => Promise<void> | void) {
    workerRef.current?.terminate();
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    worker.onmessage = async (event: MessageEvent<EngineMessage>) => {
      const data = event.data;
      if (data.kind === 'progress') { setProgress(data.percent); return; }
      worker.terminate();
      workerRef.current = null;
      setBusy(false);
      if (data.kind === 'error') { setError(data.message); setMessage(''); return; }
      try { await onResult(data); }
      catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save the processed effect.'); }
    };
    worker.onerror = (event) => {
      worker.terminate(); workerRef.current = null; setBusy(false);
      setError(event.message || 'The GRKit WebAssembly worker stopped unexpectedly.');
    };
    setBusy(true); setProgress(0); setError(''); setMessage('Preparing GRKit engine…');
    return worker;
  }

  async function importLut(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_LUT_BYTES) { setError('LUT files must be 128 MB or smaller.'); return; }
    if (!/\.(cube|png|tif|tiff|xmp)$/i.test(file.name)) { setError('Supported formats: .cube, .png, .tif, .tiff and .xmp.'); return; }
    try {
      const profile = await loadCameraProfile(target);
      const bytes = await file.arrayBuffer();
      const name = displayName(file.name);
      const worker = startWorker(async (data) => {
        if (data.kind !== 'lut-result') throw new Error('Unexpected GRKit response.');
        const record: StoredEffect = {
          id: data.id, name: data.name, cameraTarget: target, sourceType: 'lut', sourceFile: data.sourceFile,
          createdAt: new Date().toISOString(), license: 'User-supplied file; redistribution rights not verified.',
          input: data.input, grade: data.grade, warnings: data.warnings, definition: data.definition,
          monochrome: false, blob: toArrayBuffer(data.blob), preview: toArrayBuffer(data.preview), icon: toArrayBuffer(data.icon),
          ...(data.sourceBytes ? { sourceBytes: toArrayBuffer(data.sourceBytes) } : {}),
        };
        try { await saveStoredEffect(record); }
        catch (storageError) {
          if (!record.sourceBytes) throw storageError;
          const { sourceBytes: _sourceBytes, ...compiledOnly } = record;
          await saveStoredEffect(compiledOnly);
          Object.assign(record, compiledOnly);
          delete record.sourceBytes;
          setMessage('Compiled effect saved, but the browser did not have enough storage for the original LUT. Keep your original file separately.');
        }
        setEffects((current) => [record, ...current.filter((item) => item.id !== record.id)]);
        setMessage(`GRKit compiled “${record.name}” successfully. ${record.sourceBytes ? 'The original LUT is also saved locally.' : 'Only the compiled effect is saved locally.'} Nothing was uploaded.`);
      });
      setMessage('');
      worker.postMessage({ kind: 'import-lut', bytes, fileName: file.name, name, input, id: makeEffectId(name), keepSource: keepSource && file.size <= 64 * 1024 * 1024, baseGamma: profile.base_gamma }, [bytes]);
    } catch (reason) { setBusy(false); setError(reason instanceof Error ? reason.message : 'Could not import this LUT.'); }
  }

  async function importFirmware(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!target.startsWith('gr4-')) { setError('Native-look extraction is currently enabled for the GR IV profile only.'); return; }
    if (file.size > MAX_FIRMWARE_BYTES) { setError('The selected firmware archive must be 256 MB or smaller.'); return; }
    try {
      const profile = await loadCameraProfile(target);
      const bytes = await file.arrayBuffer();
      const worker = startWorker(async (data) => {
        if (data.kind !== 'native-result') throw new Error('Unexpected GRKit response.');
        if (!data.looks.length) { setMessage('No supported native looks were found in this file.'); return; }
        const records: StoredEffect[] = data.looks.map((look) => ({
          id: look.id, name: look.name, cameraTarget: target, sourceType: 'native', sourceFile: file.name,
          createdAt: new Date().toISOString(), license: 'Derived locally from user-supplied firmware; redistribution rights not verified.',
          warnings: [], definition: look.definition, monochrome: look.monochrome,
          blob: toArrayBuffer(look.blob), preview: toArrayBuffer(look.preview), icon: toArrayBuffer(look.icon), tone: toArrayBuffer(look.tone), firmwareVersion: look.version,
        }));
        for (const record of records) await saveStoredEffect(record);
        const latest = await listStoredEffects();
        setEffects(latest.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        setMessage(`Extracted ${records.length} native looks. The original firmware file was not saved.`);
      });
      setMessage('');
      worker.postMessage({ kind: 'native-looks', bytes, baseGamma: profile.base_gamma }, [bytes]);
    } catch (reason) { setBusy(false); setError(reason instanceof Error ? reason.message : 'Could not read this firmware file.'); }
  }

  async function removeEffect(id: string) {
    try { await deleteStoredEffect(id); setEffects((current) => current.filter((effect) => effect.id !== id)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not remove this effect.'); }
  }

  return (
    <section className="engine-workspace">
      <div className="section-head"><div><p className="eyebrow">RUST + WEBASSEMBLY · REAL ENGINE</p><h2>GRKit Engine</h2><p className="section-sub">Compile your own LUTs and extract supported native looks locally in your browser. Original files stay on your device.</p></div><span className="engine-ready"><i /> WASM ENGINE</span></div>
      <div className="engine-setup"><label><span className="field-label">CAMERA PROFILE</span><select value={target} onChange={(event) => setTarget(event.target.value)} disabled={busy}>{CAMERA_PROFILES.map((profile) => <option key={profile.target} value={profile.target}>{profile.label}</option>)}</select><small>{profileStatus} · Profile data is bundled with GR Studio and attributed to GRKit 1.7.2.</small></label>
        <label><span className="field-label">LUT INPUT ENCODING</span><select value={input} onChange={(event) => setInput(event.target.value)} disabled={busy}>{INPUTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><small>Auto detect is recommended when the LUT encoding is unknown.</small></label></div>
      <div className="engine-actions"><article className="engine-action-card"><span className="action-index">01 / LUT IMPORT</span><h3>Compile a Film Look</h3><p>Import a .cube, PNG/TIFF HALD LUT, or Lightroom .xmp preset. GRKit fits and compiles it into a camera effect file.</p><label className="source-retain"><input type="checkbox" checked={keepSource} disabled={busy} onChange={(event) => setKeepSource(event.target.checked)}/> Keep original LUT locally (up to 64 MB)</label><button className="primary-button" disabled={busy || profileStatus !== 'Camera profile ready'} onClick={() => lutInput.current?.click()}>Choose LUT file</button><input ref={lutInput} className="visually-hidden" type="file" accept=".cube,.png,.tif,.tiff,.xmp" onChange={importLut}/></article>
        <article className="engine-action-card"><span className="action-index">02 / NATIVE LOOKS</span><h3>Read Camera Looks</h3><p>Choose your own GR IV firmware archive. GRKit extracts compatible look definitions and previews in local browser memory.</p><button className="outline-button" disabled={busy || !target.startsWith('gr4-') || profileStatus !== 'Camera profile ready'} onClick={() => firmwareInput.current?.click()}>Choose firmware ZIP / BIN</button><input ref={firmwareInput} className="visually-hidden" type="file" accept=".zip,.bin" onChange={importFirmware}/></article></div>
      {busy && <div className="engine-progress"><div className="progress-label"><span>{message || 'Processing with GRKit…'}</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{ width: `${progress}%` }}/></div><small>Processing runs in a Web Worker so the interface remains responsive.</small></div>}
      {message && !busy && <p className="feedback success">{message}</p>}{error && <p className="feedback error">{error}</p>}
      <div className="stored-effects-head"><div><p className="eyebrow">LOCAL BINARY LIBRARY</p><h3>My compiled effects <span>{effects.length}</span></h3></div><span>INDEXEDDB · THIS BROWSER ONLY</span></div>
      {effects.length ? <div className="stored-effects">{effects.map((effect) => <article className="stored-effect" key={effect.id}><div className="stored-effect-mark">{effect.sourceType === 'native' ? 'N' : 'L'}</div><div className="stored-effect-main"><strong>{effect.name}</strong><span>{effect.id} · {effect.cameraTarget} · {effect.sourceType === 'native' ? `Native ${effect.firmwareVersion ?? ''}` : `LUT · Grade ${effect.grade ?? '—'}`}</span><small>{effect.sourceFile} · {new Date(effect.createdAt).toLocaleDateString()}</small></div>{effect.sourceBytes && <button className="small-action" onClick={() => downloadSource(effect)}>Original LUT</button>}<button className="small-action" onClick={() => downloadEffect(effect)}>Export .GRF</button><button className="small-action remove" onClick={() => removeEffect(effect.id)}>Remove</button></article>)}</div>
        : <div className="stored-empty">No compiled effects yet. Import a LUT above to create your first GRKit effect.</div>}
      <div className="engine-boundary"><strong>Storage & licensing</strong><p>Compiled effects are stored in this browser's IndexedDB. They are not uploaded to GitHub, Netlify, or any server. Imported LUTs and firmware-derived looks are marked as user-supplied; do not publish or redistribute them unless you have verified the applicable rights.</p></div>
    </section>
  );
}
