const workspaces = [
  { number: '01', title: 'Film Library', description: 'Browse, import, and organize film looks.', status: 'Planned' },
  { number: '02', title: 'Look Editor', description: 'Tune color, tone, and LUT-based looks.', status: 'Planned' },
  { number: '03', title: 'Recipes', description: 'Build and manage camera recipes.', status: 'Planned' },
  { number: '04', title: 'SD Card Studio', description: 'Validate and prepare camera packages.', status: 'Planned' },
];

export default function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="GR Studio home">
          <span className="brand-mark">GR</span>
          <span>STUDIO</span>
        </a>
        <span className="version">FOUNDATION · 0.1.0</span>
      </header>

      <section className="hero">
        <p className="eyebrow">OPEN SOURCE CAMERA WORKSPACE</p>
        <h1>Your GR workflow.<br /><em>Your creative control.</em></h1>
        <p className="intro">
          A free, open-source workspace built on the GRKit foundation.
          Independent tools, transparent licenses, and camera-safe workflows.
        </p>
        <div className="hero-meta">
          <span><i className="dot" /> Phase 1 foundation</span>
          <span>Built for the RICOH GR community</span>
        </div>
      </section>

      <section className="workspace">
        <div className="section-heading">
          <div>
            <p className="eyebrow">WORKSPACES</p>
            <h2>Creative tools</h2>
          </div>
          <span className="count">04 MODULES</span>
        </div>
        <div className="cards">
          {workspaces.map((item) => (
            <article className="card" key={item.number}>
              <div className="card-top"><span>{item.number}</span><span className="status">{item.status}</span></div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <span className="card-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <span>GR STUDIO · FREE & OPEN SOURCE</span>
        <span>Independent project · Not affiliated with Ricoh</span>
      </footer>
    </main>
  );
}
