import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  CATALOG_STORAGE_KEY,
  FAVORITES_STORAGE_KEY,
  parseCatalogImport,
  readStoredCatalog,
  readStoredFavorites,
} from './catalog/model';
import type { FilmLook } from './catalog/model';

 type View = 'library' | 'engine' | 'about';
 type Filter = 'all' | 'favorites' | 'original' | 'community' | 'third-party';

export default function App() {
  const [view, setView] = useState<View>('library');
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [looks, setLooks] = useState<FilmLook[]>(readStoredCatalog);
  const [favorites, setFavorites] = useState<string[]>(readStoredFavorites);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const activeLook = looks.find((look) => look.id === selected) ?? null;
  const visibleLooks = useMemo(() => looks.filter((look) => {
    const matchesQuery = `${look.name} ${look.id} ${look.description ?? ''} ${look.license}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === 'all'
      || (filter === 'favorites' && favorites.includes(look.id))
      || (filter === 'original' && look.source.type === 'original')
      || (filter === 'community' && look.source.type === 'user-contributed')
      || (filter === 'third-party' && look.source.type === 'third-party');
    return matchesQuery && matchesFilter;
  }), [looks, favorites, query, filter]);

  function persistLooks(next: FilmLook[]) {
    setLooks(next);
    localStorage.setItem(CATALOG_STORAGE_KEY, JSON.stringify(next));
  }

  function persistFavorites(next: string[]) {
    setFavorites(next);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNotice('');
    setError('');
    try {
      const result = parseCatalogImport(await file.text());
      if (result.errors.length) {
        setError(result.errors.slice(0, 6).join(' '));
        return;
      }
      const existing = new Set(looks.map((look) => look.id));
      const duplicates = result.looks.filter((look) => existing.has(look.id));
      if (duplicates.length) {
        setError(`These IDs already exist: ${duplicates.map((look) => look.id).join(', ')}. Remove or rename them in the source file before importing.`);
        return;
      }
      persistLooks([...looks, ...result.looks]);
      setNotice(`Imported ${result.looks.length} ${result.looks.length === 1 ? 'look' : 'looks'} into this browser.`);
      setFilter('all');
      setQuery('');
    } catch {
      setError('The file could not be read. Please try a UTF-8 JSON file.');
    } finally {
      event.target.value = '';
    }
  }

  function exportCatalog() {
    const blob = new Blob([JSON.stringify(looks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'gr-studio-film-catalog.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function toggleFavorite(id: string) {
    persistFavorites(favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id]);
  }

  function removeLook(id: string) {
    const next = looks.filter((look) => look.id !== id);
    persistLooks(next);
    persistFavorites(favorites.filter((item) => item !== id));
    setSelected(null);
    setNotice(`Removed ${id} from this browser's catalog.`);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" onClick={() => { setView('library'); setSelected(null); }} aria-label="GR Studio home">
          <span className="brand-mark">GR</span><span>STUDIO</span>
        </a>
        <div className="topbar-right"><span className="version">PHASE 2 · CATALOG</span><span className="local-pill"><i /> LOCAL WORKSPACE</span></div>
      </header>

      <section className="intro-row">
        <div><p className="eyebrow">OPEN SOURCE CAMERA WORKSPACE</p><h1>Make the look<br /><em>your own.</em></h1>
          <p className="intro">A local-first workspace for organizing film-look metadata and preparing the next generation of GRKit-powered tools.</p>
        </div>
        <div className="intro-aside"><span className="aside-number">02</span><span>FILM CATALOG<br />FOUNDATION</span><span className="aside-line" /></div>
      </section>

      <nav className="main-nav" aria-label="Main navigation">
        <button className={view === 'library' ? 'nav-item active' : 'nav-item'} onClick={() => { setView('library'); setSelected(null); }}>Film Library <span>{String(looks.length).padStart(2, '0')}</span></button>
        <button className={view === 'engine' ? 'nav-item active' : 'nav-item'} onClick={() => { setView('engine'); setSelected(null); }}>GRKit Engine</button>
        <button className={view === 'about' ? 'nav-item active' : 'nav-item'} onClick={() => { setView('about'); setSelected(null); }}>Project & licenses</button>
      </nav>

      {view === 'library' && (
        <section className="library-section">
          {activeLook ? (
            <div className="detail-view">
              <button className="back-link" onClick={() => setSelected(null)}>← Back to library</button>
              <div className="detail-head"><div><p className="eyebrow">FILM LOOK RECORD</p><h2>{activeLook.name}</h2><p className="detail-id">{activeLook.id} · v{activeLook.version}</p></div>
                <button className="outline-button" onClick={() => toggleFavorite(activeLook.id)}>{favorites.includes(activeLook.id) ? '★ Saved' : '☆ Save look'}</button></div>
              <div className="detail-grid"><div className="detail-panel"><span className="field-label">DESCRIPTION</span><p>{activeLook.description || 'No description supplied.'}</p><span className="field-label">LICENSE</span><p>{activeLook.license}</p><span className="field-label">SOURCE</span><p>{activeLook.source.type} · {activeLook.source.author}</p><a className="source-link" href={activeLook.source.url} target="_blank" rel="noreferrer">Open source reference ↗</a></div>
                <div className="detail-panel"><span className="field-label">CAMERA COMPATIBILITY</span><p>{activeLook.cameraCompatibility?.join(', ') || 'Not specified — verify before use.'}</p><span className="field-label">FILES REFERENCED</span><p>{activeLook.files?.join('\n') || 'No files listed. This record is metadata only.'}</p><span className="field-label">ATTRIBUTION</span><p>{activeLook.attribution || 'No additional attribution supplied.'}</p></div></div>
              <p className="notice">This record describes a catalog entry. It does not contain or apply a camera effect by itself.</p>
              <button className="danger-link" onClick={() => removeLook(activeLook.id)}>Remove from local catalog</button>
            </div>
          ) : (
            <>
              <div className="section-head"><div><p className="eyebrow">YOUR COLLECTION</p><h2>Film Library</h2><p className="section-sub">Keep provenance and license details attached to every look.</p></div>
                <div className="action-row"><button className="outline-button" onClick={exportCatalog} disabled={!looks.length}>Export JSON</button><button className="primary-button" onClick={() => fileInput.current?.click()}>＋ Import catalog</button><input ref={fileInput} className="visually-hidden" type="file" accept=".json,application/json" onChange={handleImport} /></div></div>
              <div className="catalog-tools"><label className="search-box"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search looks, IDs, licenses..." /></label>
                <div className="filter-row">{(['all', 'favorites', 'original', 'community', 'third-party'] as Filter[]).map((item) => <button key={item} className={filter === item ? 'filter active' : 'filter'} onClick={() => setFilter(item)}>{item === 'all' ? 'All' : item === 'favorites' ? 'Saved' : item === 'original' ? 'Original' : item === 'community' ? 'Community' : 'Third-party'}</button>)}</div></div>
              {notice && <p className="feedback success">{notice}</p>}{error && <p className="feedback error">{error}</p>}
              {visibleLooks.length ? <div className="look-grid">{visibleLooks.map((look) => <article className="look-card" key={look.id}><div className="look-art"><span className="art-mark">GR</span><button aria-label={favorites.includes(look.id) ? 'Remove from saved' : 'Save look'} className="favorite-button" onClick={() => toggleFavorite(look.id)}>{favorites.includes(look.id) ? '★' : '☆'}</button><span className="art-index">{look.source.type.replace('-', ' ')}</span></div><button className="look-info" onClick={() => setSelected(look.id)}><span className="look-name">{look.name}</span><span className="look-meta">{look.id} · {look.license}</span><span className="look-desc">{look.description || 'Open record to review provenance and compatibility.'}</span></button></article>)}</div>
                : <div className="empty-state"><div className="empty-symbol">＋</div><p className="eyebrow">NO LOOKS {looks.length ? 'MATCH THIS FILTER' : 'YET'}</p><h3>{looks.length ? 'Nothing found.' : 'Your catalog starts here.'}</h3><p>{looks.length ? 'Try another search or filter.' : 'Import a JSON catalog record to begin. We keep the upstream film assets out until their provenance and redistribution rights are verified.'}</p><button className="primary-button" onClick={() => fileInput.current?.click()}>Import film-look metadata</button><span className="template-hint">Use catalog/schemas/film-look.schema.json as the record format.</span></div>}
              <div className="catalog-foot"><span>{looks.length} RECORDS STORED LOCALLY</span><span>NO ACCOUNT · NO UPLOAD · YOUR BROWSER ONLY</span></div>
            </>
          )}
        </section>
      )}

      {view === 'engine' && <section className="info-section"><p className="eyebrow">RUST + WEBASSEMBLY</p><h2>GRKit Engine integration</h2><p className="section-sub">The upstream engine APIs have been inspected. The browser binding is the next integration milestone; this page deliberately does not simulate engine output.</p><div className="engine-card"><div className="engine-status"><span className="status-dot pending" />INTEGRATION IN PROGRESS</div><h3>Verified upstream capabilities</h3><ul><li>LUT / Lightroom XMP import and fitting</li><li>Native-look extraction from user-supplied firmware files</li><li>Effect preview LUT generation</li><li>Camera package assembly and recipe encode/decode</li></ul><div className="engine-note"><strong>Safety boundary</strong><p>Firmware remains user-supplied and local. GR Studio will not host or redistribute official camera firmware.</p></div><a className="source-link" href="https://github.com/Poohnarak/GR-Studio/tree/main/crates/grkit-wasm" target="_blank" rel="noreferrer">Review the upstream GRKit WASM crate ↗</a></div></section>}

      {view === 'about' && <section className="info-section"><p className="eyebrow">TRANSPARENCY FIRST</p><h2>Project & licenses</h2><p className="section-sub">GR Studio builds on GRKit while preserving upstream notices and separate third-party terms.</p><div className="license-grid"><article><span className="field-label">UPSTREAM CORE</span><h3>AGPL-3.0-only</h3><p>GRKit workspace license. Preserve source notices and provide corresponding source when distributing covered binaries.</p></article><article><span className="field-label">CATALOG CONTENT</span><h3>Provenance required</h3><p>Each imported record must declare its source and license. No look assets are bundled by default.</p></article><article><span className="field-label">CAMERA FIRMWARE</span><h3>User supplied</h3><p>Official firmware files are not included, mirrored, or distributed by GR Studio.</p></article></div><a className="source-link" href="https://github.com/Poohnarak/GR-Studio/blob/main/THIRD_PARTY_LICENSES.md" target="_blank" rel="noreferrer">Read third-party license register ↗</a></section>}

      <footer className="app-footer"><span>GR STUDIO · FREE & OPEN SOURCE</span><span>Independent project · Not affiliated with Ricoh</span></footer>
    </main>
  );
}
