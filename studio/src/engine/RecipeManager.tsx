import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { emptyRecipe, effectCode, loadRecipes, saveRecipes } from './recipes';
import type { RecipeFamily, StudioRecipe } from './recipes';
import { listStoredEffects } from './storage';
import type { StoredEffect } from './storage';

const FAMILIES: Array<{ value: RecipeFamily; label: string }> = [
  { value: 'gr3', label: 'GR III / GR IIIx' }, { value: 'gr4', label: 'GR IV' }, { value: 'gr4Monochrome', label: 'GR IV Monochrome' },
];

function downloadFile(name: string, bytes: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url);
}

export default function RecipeManager() {
  const [recipes, setRecipes] = useState<StudioRecipe[]>(loadRecipes);
  const [selectedId, setSelectedId] = useState<number | null>(recipes[0]?.id ?? null);
  const [effects, setEffects] = useState<StoredEffect[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const selected = recipes.find((recipe) => recipe.id === selectedId) ?? null;

  useEffect(() => { listStoredEffects().then(setEffects).catch(() => setError('Could not read the local Film Library.')); return () => workerRef.current?.terminate(); }, []);

  function commit(next: StudioRecipe[]) {
    try { saveRecipes(next); setRecipes(next); setStatus('Recipe library saved in this browser.'); setError(''); }
    catch { setError('Browser storage is full or unavailable. Export your recipes to keep a backup.'); }
  }

  function patchSelected(patch: Partial<StudioRecipe>) {
    if (!selected) return;
    commit(recipes.map((recipe) => recipe.id === selected.id ? { ...recipe, ...patch } : recipe));
  }

  function runWorker(payload: { kind: 'encode-recipes'; recipes: unknown } | { kind: 'decode-recipes'; bytes: ArrayBuffer }): Promise<unknown> {
    workerRef.current?.terminate();
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = worker;
    setBusy(true); setError('');
    return new Promise((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<{ kind: string; bytes?: Uint8Array; recipes?: unknown; message?: string }>) => {
        worker.terminate(); workerRef.current = null; setBusy(false);
        if (event.data.kind === 'error') reject(new Error(event.data.message));
        else resolve(event.data);
      };
      worker.onerror = (event) => { worker.terminate(); workerRef.current = null; setBusy(false); reject(new Error(event.message || 'Recipe worker failed.')); };
      if (payload.kind === 'decode-recipes') worker.postMessage(payload, [payload.bytes]);
      else worker.postMessage(payload);
    });
  }

  function addRecipe() {
    const family: RecipeFamily = selected?.family ?? 'gr4';
    const next = emptyRecipe(family, new Set(recipes.map((recipe) => recipe.id)));
    const updated = [...recipes, next]; commit(updated); setSelectedId(next.id);
  }

  async function exportBinary() {
    try {
      const result = await runWorker({ kind: 'encode-recipes', recipes });
      const bytes = (result as { bytes: Uint8Array }).bytes;
      downloadFile('GRKIT-RECIPES.BIN', bytes, 'application/octet-stream');
      setStatus('Validated and exported GRKIT/RECIPES.BIN using the GRKit engine.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Recipe library failed GRKit validation.'); }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    try {
      if (file.name.toLowerCase().endsWith('.bin')) {
        const bytes = await file.arrayBuffer();
        const result = await runWorker({ kind: 'decode-recipes', bytes });
        const incoming = (result as { recipes: StudioRecipe[] }).recipes;
        if (!Array.isArray(incoming)) throw new Error('The selected recipe file is invalid.');
        const taken = new Set(recipes.map((recipe) => recipe.id));
        const normalized = incoming.map((recipe) => { const id = Number.isInteger(recipe.id) && recipe.id > 0 && !taken.has(recipe.id) ? recipe.id : emptyRecipe(recipe.family, taken).id; taken.add(id); return { ...recipe, id }; });
        const updated = [...recipes, ...normalized].slice(0, 64); commit(updated); setSelectedId(normalized[0]?.id ?? selectedId);
        setStatus(`Imported ${incoming.length} recipes from the GRKit binary library.`);
      } else {
        const parsed: unknown = JSON.parse(await file.text());
        if (!Array.isArray(parsed)) throw new Error('Recipe JSON must contain an array.');
        await runWorker({ kind: 'encode-recipes', recipes: parsed });
        const taken = new Set(recipes.map((recipe) => recipe.id));
        const normalized = (parsed as StudioRecipe[]).map((recipe) => { const id = Number.isInteger(recipe.id) && recipe.id > 0 && !taken.has(recipe.id) ? recipe.id : emptyRecipe(recipe.family, taken).id; taken.add(id); return { ...recipe, id }; });
        const updated = [...recipes, ...normalized].slice(0, 64); commit(updated); setSelectedId(normalized[0]?.id ?? selectedId);
        setStatus(`Imported ${parsed.length} validated recipes from JSON.`);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not import recipe library.'); }
  }

  const availableEffects = selected && selected.family !== 'gr4Monochrome' ? effects.filter((effect) => selected.family === 'gr3' ? effect.cameraTarget.startsWith('gr3-') : effect.cameraTarget.startsWith('gr4-')) : [];
  const selectedEffectCode = selected && selected.look.kind === 'effect' ? selected.look.code : null;
  const selectedEffect = selectedEffectCode === null ? undefined : availableEffects.find((effect) => effectCode(effect.id) === selectedEffectCode);

  return <section className="recipe-workspace">
    <div className="section-head"><div><p className="eyebrow">CAMERA SETTINGS · GRKIT RECIPE FORMAT</p><h2>Recipe Studio</h2><p className="section-sub">Create and validate camera recipes, then export the binary library understood by GRKit. Recipe data stays in this browser.</p></div><div className="action-row"><button className="outline-button" onClick={() => importRef.current?.click()} disabled={busy}>Import</button><button className="primary-button" onClick={exportBinary} disabled={busy || !recipes.length}>Export .BIN</button><input ref={importRef} className="visually-hidden" type="file" accept=".json,.bin,application/json,application/octet-stream" onChange={importFile}/></div></div>
    {status && <p className="feedback success">{status}</p>}{error && <p className="feedback error">{error}</p>}
    <div className="recipe-layout"><aside className="recipe-list"><div className="recipe-list-head"><span>MY RECIPES · {recipes.length}/64</span><button onClick={addRecipe} disabled={busy}>＋ New</button></div>{recipes.map((recipe) => <button key={recipe.id} className={selectedId === recipe.id ? 'recipe-list-item active' : 'recipe-list-item'} onClick={() => setSelectedId(recipe.id)}><strong>{recipe.name}</strong><span>{FAMILIES.find((family) => family.value === recipe.family)?.label} · {recipe.look.kind}</span></button>)}{!recipes.length && <p className="recipe-list-empty">No recipes yet.</p>}</aside>
      {selected ? <div className="recipe-editor"><div className="recipe-editor-head"><div><span className="field-label">RECIPE EDITOR</span><h3>{selected.name}</h3></div><button className="small-action remove" onClick={() => { const next = recipes.filter((recipe) => recipe.id !== selected.id); commit(next); setSelectedId(next[0]?.id ?? null); }}>Delete</button></div>
        <div className="recipe-form-grid"><label><span className="field-label">RECIPE NAME (MAX 16)</span><input maxLength={16} value={selected.name} onChange={(event) => patchSelected({ name: event.target.value })}/></label><label><span className="field-label">CAMERA FAMILY</span><select value={selected.family} onChange={(event) => patchSelected({ family: event.target.value as RecipeFamily, look: { kind: 'kept' } })}>{FAMILIES.map((family) => <option key={family.value} value={family.value}>{family.label}</option>)}</select></label><label><span className="field-label">FILM LOOK</span><select value={selected.look.kind === 'effect' ? 'effect' : selected.look.kind} onChange={(event) => patchSelected({ look: event.target.value === 'effect' ? { kind: 'effect', code: availableEffects[0] ? effectCode(availableEffects[0].id) : 0, adjustments: Array(9).fill(0), keepColor: 0 } : { kind: event.target.value as 'kept' | 'off' } })}><option value="kept">Keep camera's current look</option><option value="off">Film Look Off</option><option value="effect" disabled={!availableEffects.length}>Use a local compiled effect</option></select></label>
          {selected.look.kind === 'effect' && <label><span className="field-label">LOCAL EFFECT</span><select value={selectedEffect?.id ?? ''} onChange={(event) => { const effect = effects.find((item) => item.id === event.target.value); if (effect) patchSelected({ look: { kind: 'effect', code: effectCode(effect.id), adjustments: Array(9).fill(0), keepColor: 0 } }); }}>{availableEffects.map((effect) => <option key={effect.id} value={effect.id}>{effect.name} ({effect.cameraTarget})</option>)}</select></label>}
          <label><span className="field-label">GRAIN LEVEL</span><select value={selected.grain?.level ?? -1} onChange={(event) => patchSelected({ grain: Number(event.target.value) < 0 ? null : { level: Number(event.target.value), size: selected.grain?.size ?? 0 }, grainStyle: Number(event.target.value) < 0 ? null : (selected.grainStyle ?? 0) })}><option value={-1}>Unchanged</option>{['Off', 'Weak', 'Medium', 'Strong', 'Extra Strong'].map((label, index) => <option key={label} value={index}>{label}</option>)}</select></label>
          <label><span className="field-label">GRAIN STYLE</span><select value={selected.grainStyle ?? 0} disabled={!selected.grain} onChange={(event) => patchSelected({ grainStyle: Number(event.target.value) })}><option value={0}>System</option><option value={1}>Film-like</option></select></label>
          <label><span className="field-label">GRAIN SIZE</span><select value={selected.grain?.size ?? 0} disabled={!selected.grain} onChange={(event) => patchSelected({ grain: selected.grain ? { ...selected.grain, size: Number(event.target.value) } : null })}><option value={0}>Auto</option><option value={1}>Small</option><option value={2}>Medium</option><option value={3}>Large</option></select></label>
          <label><span className="field-label">EXPOSURE COMPENSATION (⅓ EV)</span><select value={selected.exposure.compensation ?? ''} onChange={(event) => patchSelected({ exposure: { ...selected.exposure, compensation: event.target.value === '' ? null : Number(event.target.value) } })}><option value="">Unchanged</option>{Array.from({ length: 19 }, (_, index) => index - 9).map((value) => <option key={value} value={value}>{value > 0 ? '+' : ''}{(value / 3).toFixed(1)} EV</option>)}</select></label>
          <label className="recipe-check"><input type="checkbox" checked={selected.enabled} onChange={(event) => patchSelected({ enabled: event.target.checked })}/> Enabled on camera</label><label className="recipe-check"><input type="checkbox" checked={selected.hidden} onChange={(event) => patchSelected({ hidden: event.target.checked })}/> Hide from ADJ list</label>
        </div>
        <div className="recipe-editor-foot"><span>Recipe ID {selected.id} · Settings are validated by GRKit on binary export.</span><button className="outline-button" onClick={() => downloadFile('gr-studio-recipes.json', JSON.stringify(recipes, null, 2), 'application/json')}>Export JSON backup</button></div>
      </div> : <div className="recipe-empty"><h3>Build your first recipe</h3><p>Start with a new recipe, choose its camera family, and set the look and camera options.</p><button className="primary-button" onClick={addRecipe}>＋ Create recipe</button></div>}</div>
    <div className="engine-boundary"><strong>Important</strong><p>Recipe files are validated and encoded with the real GRKit Rust engine. A recipe that selects a Film Look requires the matching compiled effect to be included in the camera package. This page does not write to an SD card or camera yet.</p></div>
  </section>;
}
