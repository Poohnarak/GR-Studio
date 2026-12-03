import { useEffect, useMemo, useRef, useState } from 'react';
import { listStoredEffects } from './storage';
import type { StoredEffect } from './storage';
import { loadRecipes } from './recipes';
import type { RecipeFamily, StudioRecipe } from './recipes';

const CAMERAS = [
  { key: 'gr3', id: 'gr3' as const, name: 'RICOH GR III / GR III HDF', family: 'gr3' as RecipeFamily, targets: ['gr3-2.10', 'gr3-2.21'], supportsEffects: true },
  { key: 'gr3x', id: 'gr3x' as const, name: 'RICOH GR IIIx / GR IIIx HDF', family: 'gr3' as RecipeFamily, targets: ['gr3-2.10', 'gr3-2.21'], supportsEffects: true },
  { key: 'gr4', id: 'gr4' as const, name: 'RICOH GR IV / GR IV HDF', family: 'gr4' as RecipeFamily, targets: ['gr4-1.11', 'gr4-1.20', 'gr4-1.20-0528', 'gr4-1.21'], supportsEffects: true },
  { key: 'gr4m', id: 'gr4' as const, name: 'RICOH GR IV Monochrome', family: 'gr4Monochrome' as RecipeFamily, targets: ['gr4-1.11', 'gr4-1.20', 'gr4-1.20-0528', 'gr4-1.21'], supportsEffects: false },
] as const;
const MODULES = [
  { id: 'RECIPES', label: 'Recipes' }, { id: 'FILMLOOK', label: 'Film Look / Image Control' },
  { id: 'FRAMING', label: 'Framing' }, { id: 'CROP', label: 'Crop' }, { id: 'GUIDES', label: 'Guides' },
  { id: 'DATE', label: 'Date Stamp' }, { id: 'GLOW', label: 'Glow' }, { id: 'BORDER', label: 'Border' }, { id: 'GRAIN', label: 'Grain' },
] as const;
type CameraKey = (typeof CAMERAS)[number]['key'];

function downloadZip(bytes: Uint8Array, camera: string) {
  const url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = `GR-Studio-${camera}.zip`; anchor.click(); URL.revokeObjectURL(url);
}

export default function SDCardStudio() {
  const [cameraKey, setCameraKey] = useState<CameraKey>('gr4');
  const [effects, setEffects] = useState<StoredEffect[]>([]);
  const [recipes, setRecipes] = useState<StudioRecipe[]>(loadRecipes);
  const [modules, setModules] = useState<string[]>(MODULES.map((module) => module.id));
  const [includeEffects, setIncludeEffects] = useState(true);
  const [includeRecipes, setIncludeRecipes] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const workerRef = useRef<Worker | null>(null);
  const camera = CAMERAS.find((item) => item.key === cameraKey)!;
  const compatibleEffects = useMemo(() => camera.supportsEffects ? effects.filter((effect) => effect.cameraTarget.startsWith(camera.family === 'gr3' ? 'gr3-' : 'gr4-')) : [], [camera, effects]);
  const compatibleRecipes = recipes.filter((recipe) => recipe.family === camera.family);
  const selectedModules = modules.filter((id) => {
    if (id === 'FILMLOOK' && !camera.supportsEffects) return false;
    if (id === 'RECIPES' && !includeRecipes) return false;
    if (id === 'FILMLOOK' && (!includeEffects || compatibleEffects.length === 0)) return false;
    return true;
  });

  useEffect(() => { listStoredEffects().then(setEffects).catch(() => setError('Could not read local compiled effects.')); return () => workerRef.current?.terminate(); }, []);

  function toggleModule(id: string, checked: boolean) {
    setModules((current) => checked ? [...current, id] : current.filter((item) => item !== id));
  }

  const canBuild = selectedModules.some((id) => id !== 'FILMLOOK') || compatibleEffects.length > 0 && includeEffects && modules.includes('FILMLOOK');

  function build() {
    workerRef.current?.terminate();
    const worker = new Worker(new URL('./package.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    setBusy(true); setProgress(0); setStage('Preparing package…'); setError(''); setSuccess('');
    worker.onmessage = (event: MessageEvent<{ kind: string; stage?: string; percent?: number; message?: string; bytes?: Uint8Array }>) => {
      const data = event.data;
      if (data.kind === 'package-progress') { setStage(data.stage ?? 'Building…'); setProgress(data.percent ?? 0); return; }
      worker.terminate(); workerRef.current = null; setBusy(false);
      if (data.kind === 'error') { setError(data.message ?? 'Package build failed.'); return; }
      if (data.kind === 'package-result' && data.bytes) {
        downloadZip(data.bytes, camera.key);
        setProgress(100); setSuccess(`GR Studio package for ${camera.name} was verified and downloaded.`);
      }
    };
    worker.onerror = (event) => { worker.terminate(); workerRef.current = null; setBusy(false); setError(event.message || 'Package worker failed.'); };
    const chosenEffects = includeEffects && camera.supportsEffects && modules.includes('FILMLOOK') ? compatibleEffects : [];
    const chosenRecipes = includeRecipes && modules.includes('RECIPES') ? compatibleRecipes : [];
    const effectBuffers = chosenEffects.map((effect) => effect.blob.slice(0));
    worker.postMessage({ camera: camera.id, targets: [...camera.targets], modules: selectedModules, effects: effectBuffers, recipes: chosenRecipes }, effectBuffers);
  }

  return <section className="sd-workspace">
    <div className="section-head"><div><p className="eyebrow">CAMERA PACKAGE · VERIFIED BUILD</p><h2>SD Card Studio</h2><p className="section-sub">Assemble a GRKit camera package from the official runtime manifests, your local effects, recipes and selected modules.</p></div><span className="engine-ready"><i /> PACKAGE BUILDER</span></div>
    <div className="sd-camera-select"><label><span className="field-label">CAMERA MODEL</span><select value={cameraKey} disabled={busy} onChange={(event) => { setCameraKey(event.target.value as CameraKey); setSuccess(''); }} >{CAMERAS.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}</select></label><div><span className="field-label">INCLUDED RUNTIME VERSIONS</span><p>{camera.targets.join(' · ')}</p><small>All listed runtime builds are included and checked against their SHA-256 manifests by GRKit.</small></div></div>
    <div className="sd-options-grid"><article className="sd-option-card"><div className="sd-option-title"><h3>Film Looks</h3><label className="toggle-label"><input type="checkbox" checked={includeEffects && camera.supportsEffects} disabled={busy || !camera.supportsEffects} onChange={(event) => setIncludeEffects(event.target.checked)}/> Include</label></div><p>{camera.supportsEffects ? `${compatibleEffects.length} compatible effects are stored locally.` : 'GR IV Monochrome packages do not include color Film Look effects.'}</p><small>Only effects compiled or extracted in this browser are considered. No unverified community assets are bundled.</small></article>
      <article className="sd-option-card"><div className="sd-option-title"><h3>Recipe Library</h3><label className="toggle-label"><input type="checkbox" checked={includeRecipes} disabled={busy} onChange={(event) => setIncludeRecipes(event.target.checked)}/> Include</label></div><p>{compatibleRecipes.length} recipes for this camera family.</p><small>Recipes are validated and encoded by GRKit during package generation.</small></article></div>
    <div className="sd-modules"><div className="stored-effects-head"><div><p className="eyebrow">CAMERA EXTENSIONS</p><h3>Modules</h3></div><span>{selectedModules.length} SELECTED</span></div><div className="sd-module-grid">{MODULES.map((module) => <label key={module.id} className="sd-module-item"><input type="checkbox" checked={selectedModules.includes(module.id)} disabled={busy || (module.id === 'FILMLOOK' && (!camera.supportsEffects || compatibleEffects.length === 0)) || (module.id === 'RECIPES' && !includeRecipes) || (module.id === 'FILMLOOK' && !includeEffects)} onChange={(event) => toggleModule(module.id, event.target.checked)}/><span><strong>{module.label}</strong><small>{module.id}.GRM</small></span></label>)}</div></div>
    <div className="sd-build-row"><div><strong>Build package</strong><p>Downloads GRKit runtime, module and guide files from the public GRKit 1.7.2 release. GRKit verifies each runtime file before assembling the ZIP.</p></div><button className="primary-button" onClick={build} disabled={busy || !canBuild || (includeEffects && camera.supportsEffects && compatibleEffects.length > 0 && !modules.includes('FILMLOOK')) || (includeRecipes && compatibleRecipes.length > 0 && !modules.includes('RECIPES'))}> {busy ? 'Building…' : 'Build camera ZIP'} </button></div>
    {busy && <div className="engine-progress"><div className="progress-label"><span>{stage}</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{ width: `${progress}%` }}/></div></div>}
    {success && <p className="feedback success">{success}</p>}{error && <p className="feedback error">{error}</p>}
    <div className="engine-boundary"><strong>Before using the SD card</strong><p>Back up the entire card first. Use a card dedicated to the selected camera, follow the installation guide included in the ZIP, and verify the exact camera/firmware combination. GR Studio downloads a ZIP only; it does not write to the card or camera directly.</p></div>
  </section>;
}
