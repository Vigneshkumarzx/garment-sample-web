import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { FabricScene } from './three/FabricScene.js';
import { initChoreography } from './choreography.js';
import { STATS, CERTS, FLOOR, TAGS, SWATCHES, FINISHES, LINES, RFQ_EMAIL } from './content.js';
import Magnetic from './components/Magnetic.jsx';
import Split from './components/Split.jsx';
import FabricSwatch from './components/FabricSwatch.jsx';
import Blueprint from './components/Blueprint.jsx';
import RFQDrawer from './components/RFQDrawer.jsx';

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = [
  { id: 'hero', label: 'Scale' },
  { id: 'capabilities', label: 'Fabric R&D' },
  { id: 'dye-lab', label: 'Dye lab' },
  { id: 'floor', label: 'Floor' },
  { id: 'production', label: 'Lines' },
];

export default function App() {
  const root = useRef(null);
  const canvas = useRef(null);
  const scene = useRef(null);
  const lenisRef = useRef(null);
  const [shade, setShade] = useState(SWATCHES[0].id);
  const [finish, setFinish] = useState(FINISHES[0].id);
  const [active, setActive] = useState(0);
  const [webgl, setWebgl] = useState(true);
  const [rfq, setRfq] = useState({ open: false, request: null });

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    try {
      scene.current = new FabricScene(canvas.current, { reducedMotion: reduced });
      scene.current.setFinish(FINISHES[0].uniforms);
    } catch (err) {
      console.warn('WebGL unavailable, falling back to a static background.', err);
      setWebgl(false);
    }

    let lenis = null;
    const raf = (time) => lenis?.raf(time * 1000);
    if (!reduced) {
      lenis = lenisRef.current = new Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = initChoreography(root.current, { reduced, onSection: setActive });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis?.destroy();
      scene.current?.dispose();
    };
  }, []);

  // freeze page scroll while the RFQ drawer is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (rfq.open) {
      lenis?.stop();
      document.documentElement.classList.add('is-locked');
    } else {
      lenis?.start();
      document.documentElement.classList.remove('is-locked');
    }
  }, [rfq.open]);

  const openRFQ = useCallback((request = { mode: 'quote' }) => setRfq({ open: true, request }), []);
  const closeRFQ = useCallback(() => setRfq((r) => ({ ...r, open: false })), []);

  const goTo = (id) => (e) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (lenisRef.current) lenisRef.current.scrollTo(el, { duration: 1.4 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  const pickShade = (s) => {
    if (s.id === shade) return;
    setShade(s.id);
    scene.current?.setColor(s.hex);
  };
  const pickFinish = (f) => {
    setFinish(f.id);
    scene.current?.setFinish(f.uniforms);
  };

  const currentShade = SWATCHES.find((s) => s.id === shade);
  const currentFinish = FINISHES.find((f) => f.id === finish);

  return (
    <div ref={root} className={`app ${webgl ? '' : 'no-webgl'}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="darkroom" aria-hidden="true" />
      <canvas ref={canvas} className="webgl" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      {/* ───────────── Navigation ───────────── */}
      <header className="nav glass">
        <a href="#hero" className="nav__logo" onClick={goTo('hero')} aria-label="Weft Knitworks, back to top">
          <span className="nav__mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Weft&nbsp;Knitworks
        </a>
        <nav className="nav__links" aria-label="Primary">
          <a href="#capabilities" onClick={goTo('capabilities')}>Capabilities</a>
          <a href="#dye-lab" onClick={goTo('dye-lab')}>Dye lab</a>
          <a href="#floor" onClick={goTo('floor')}>Factory floor</a>
          <a href="#production" onClick={goTo('production')}>Production lines</a>
        </nav>
        <button type="button" className="btn btn--dark btn--small" onClick={() => openRFQ({ mode: 'quote' })}>
          Request a quote
        </button>
      </header>

      {/* ───────────── Section rail ───────────── */}
      <aside className="rail" aria-hidden="true">
        {SECTIONS.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} onClick={goTo(s.id)} className={`rail__item ${active === i ? 'is-active' : ''}`} tabIndex={-1}>
            <span className="rail__num">0{i + 1}</span>
            <span className="rail__label">{s.label}</span>
          </a>
        ))}
      </aside>

      <main id="main">
        {/* ───────────── 01 Hero: scale & precision ───────────── */}
        <section className="hero" id="hero" data-section="0">
          <div className="hero__content container">
            <p className="eyebrow hero__eyebrow">
              <span className="dot" /> OEM / ODM knitwear manufacturer · Export
            </p>
            <h1 className="hero__title">
              <span className="line">
                <Split text="Precision Knitwear" />
              </span>
              <span className="line">
                <Split text="Engineering at" />
              </span>
              <span className="line">
                <Split text="Global Scale." className="serif" />
              </span>
            </h1>
            <div className="hero__row">
              <p className="hero__lede">
                One vertically integrated campus for your T-shirt programme: yarn spinning, knitting and bio-enzyme washing,
                then automated cutting and export-grade stitching, packed to your retail spec.
              </p>
              <div className="hero__cta">
                <Magnetic className="btn btn--dark" onClick={() => openRFQ({ mode: 'kit' })}>
                  Request sample swatch kit
                </Magnetic>
                <Magnetic className="btn btn--ghost" onClick={() => openRFQ({ mode: 'audit' })}>
                  Book factory audit
                </Magnetic>
              </div>
            </div>
          </div>
          <div className="hero__telemetry container" aria-hidden="true">
            <span className="live-dot" /> Floor telemetry
          </div>
          <dl className="hero__stats container">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>
                  {s.value}
                  <small>{s.unit}</small>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ───────────── Compliance & export certification strip ───────────── */}
        <div className="certs" aria-label="Compliance and export certifications">
          <div className="certs__inner container">
            <p className="certs__label">Certified &amp; audited for export</p>
            <ul className="certs__list">
              {CERTS.map((c) => (
                <li key={c.id} className="cert">
                  <svg className="cert__seal" viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="10.5" />
                    <circle cx="12" cy="12" r="7" strokeDasharray="1.5 2" />
                    <path d="M8.5 12.2l2.3 2.3 4.7-4.9" />
                  </svg>
                  <span>
                    <strong>{c.name}</strong>
                    <small>{c.detail}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ───────────── 02 Fabric R&D & technical capabilities ───────────── */}
        <section className="micro" id="capabilities" data-section="1">
          <div className="micro__pin">
            <div className="micro__dof" aria-hidden="true" />
            <div className="micro__intro container">
              <p className="eyebrow">
                <span className="idx">02</span> Fabric R&amp;D &amp; technical capabilities
              </p>
              <h2 className="h2">
                Knitted to spec,
                <br />
                <em className="serif">down to the loop.</em>
              </h2>
              <p className="lede">
                Every programme starts in our knitting R&amp;D room, where weight, stretch and shrinkage are locked before
                bulk yarn is booked.
              </p>
            </div>

            <div className="tags">
              {TAGS.map((t, i) => (
                <article key={t.k} className={`tag tag--${i + 1} glass`}>
                  <span className="tag__pin" aria-hidden="true">
                    <i />
                  </span>
                  <header>
                    <span className="tag__k">{t.k}</span>
                    <h3>{t.title}</h3>
                  </header>
                  <p>{t.body}</p>
                  <footer>{t.meta}</footer>
                </article>
              ))}
            </div>

            <div className="micro__hud container" aria-hidden="true">
              <div className="hud glass">
                <span className="hud__label">Magnification</span>
                <span className="hud__val">
                  ×<span className="js-mag">1</span>
                </span>
              </div>
              <div className="hud glass">
                <span className="hud__label">Structure</span>
                <span className="hud__val">Plain knit · 1/1</span>
              </div>
            </div>
          </div>
        </section>

        {/* ───────────── 03 Pantone shade matching & wash lab ───────────── */}
        <section className="dye" id="dye-lab" data-section="2">
          <div className="dye__inner container">
            <div className="dye__col">
              <p className="eyebrow">
                <span className="idx">03</span> Dyeing &amp; finishing lab
              </p>
              <h2 className="h2 h2--lab">
                Precision Pantone® shade matching
                <br />
                <em className="serif">&amp; bio-silicone wash lab.</em>
              </h2>
              <p className="lede">
                Send a Pantone® reference or a physical standard. We return lab dips on your base fabric and test dye
                reactivity and hand-feel finishes before you approve bulk.
              </p>

              <div className="lab">
                <div className="lab__group">
                  <span className="lab__label" id="shade-label">
                    Lab dip shade
                  </span>
                  <div className="swatches" role="radiogroup" aria-labelledby="shade-label">
                    {SWATCHES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={shade === s.id}
                        className={`swatch ${shade === s.id ? 'is-active' : ''}`}
                        onClick={() => pickShade(s)}
                      >
                        <span className="swatch__chip" style={{ '--c': s.hex }} />
                        <span className="swatch__name">{s.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lab__group">
                  <span className="lab__label" id="finish-label">
                    Finish
                  </span>
                  <div className="seg seg--lab" role="radiogroup" aria-labelledby="finish-label">
                    {FINISHES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        role="radio"
                        aria-checked={finish === f.id}
                        className={`seg__item ${finish === f.id ? 'is-active' : ''}`}
                        onClick={() => pickFinish(f)}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="dye__card glass" aria-live="polite">
                  <div className="dye__card-row">
                    <span className="hud__label">Recipe on test</span>
                    <span className="dye__chip" style={{ '--c': currentShade.hex }} />
                  </div>
                  <p className="dye__source" key={`${currentShade.id}-${currentFinish.id}`}>
                    {currentShade.name}, {currentFinish.name.toLowerCase()}
                  </p>
                  <p className="dye__note">
                    {currentShade.recipe}. {currentFinish.note}
                  </p>
                  <dl className="dye__specs">
                    <div>
                      <dt>Shade tolerance</dt>
                      <dd>ΔE ≤ 1.0 CMC</dd>
                    </div>
                    <div>
                      <dt>Wash fastness</dt>
                      <dd>Grade 4–5</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ───────────── 04 Factory floor: the sheet becomes the garment ───────────── */}
        <section className="floor" id="floor" data-section="3">
          <div className="floor__grid container">
            <div className="floor__stage" aria-hidden="true">
              <p className="floor__caption">
                <span className="live-dot" /> Fig. 04 · Knit strip to lockstitch · finished body
              </p>
            </div>

            <div className="floor__col">
              <header className="floor__head">
                <p className="eyebrow">
                  <span className="idx">04</span> Factory infrastructure
                </p>
                <h2 className="h2">
                  Vertically integrated
                  <br />
                  <em className="serif">production floor.</em>
                </h2>
                <p className="lede">From raw combed yarn to export-packed cartons under one roof.</p>
              </header>

              <ol className="pillars">
                {FLOOR.map((f) => (
                  <li key={f.id} className="pillar">
                    <span className="pillar__rule" aria-hidden="true" />
                    <span className="pillar__k">{f.k}</span>
                    <div className="pillar__body">
                      <h3 className="pillar__title">{f.title}</h3>
                      <p className="pillar__kit">{f.kit}</p>
                    </div>
                    <p className="pillar__metric">
                      {f.metric}
                      <small>
                        {f.unit}
                        <span>{f.metricLabel}</span>
                      </small>
                    </p>
                    <ul className="pillar__specs">
                      {f.specs.map((sp) => (
                        <li key={sp}>{sp}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ───────────── 05 Production lines & OEM/ODM catalogue ───────────── */}
        <section className="shop" id="production" data-section="4">
          <div className="container">
            <div className="shop__head">
              <div>
                <p className="eyebrow">
                  <span className="idx">05</span> OEM / ODM production lines
                </p>
                <h2 className="h2">
                  Four lines,
                  <br />
                  <em className="serif">built for reorders.</em>
                </h2>
              </div>
              <p className="lede shop__lede">
                Bring a tech pack for OEM, or start from our tested blocks for ODM. Each line runs on dedicated knitting and
                sewing capacity.
              </p>
            </div>

            <div className="shop__grid">
              {LINES.map((l, i) => (
                <article className={`line line--${i + 1}`} key={l.id}>
                  <div className="line__plate">
                    <figure className="line__swatch">
                      <FabricSwatch type={l.swatch.type} color={l.swatch.color} label={`Macro fabric swatch: ${l.swatch.name}`} />
                      <figcaption className="line__lens">
                        <span>{l.swatch.mag}</span> {l.swatch.name}
                      </figcaption>
                    </figure>
                    <figure className="line__bp">
                      <Blueprint spec={l.blueprint} title={l.title} />
                    </figure>
                  </div>
                  <div className="line__body">
                    <p className="line__code">{l.code}</p>
                    <div className="line__copy">
                      <h3 className="line__title">{l.title}</h3>
                      <p className="line__meta">{l.spec}</p>
                    </div>
                    <dl className="line__specs">
                      <div>
                        <dt>MOQ</dt>
                        <dd>
                          {l.moq}
                          <small>pcs</small>
                        </dd>
                      </div>
                      <div>
                        <dt>Lead time</dt>
                        <dd>
                          {l.lead}
                          <small>days</small>
                        </dd>
                      </div>
                      <div>
                        <dt>{l.gsmLabel || 'GSM range'}</dt>
                        <dd>{l.gsm}</dd>
                      </div>
                    </dl>
                    <Magnetic
                      className="btn btn--dark line__cta"
                      strength={0.2}
                      onClick={() => openRFQ({ mode: 'quote', ...l.rfq })}
                      aria-label={`Configure bulk quote: ${l.title}`}
                    >
                      Configure bulk quote
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                        <path d="M1 7h12M7.5 1.5 13 7l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                    </Magnetic>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <footer className="footer container">
            <p className="footer__big">
              Your spec,<span className="serif"> at production scale.</span>
            </p>
            <div className="footer__cta">
              <Magnetic className="btn btn--dark" onClick={() => openRFQ({ mode: 'quote' })}>
                Send a tech pack
              </Magnetic>
              <a className="link" href={`mailto:${RFQ_EMAIL}`}>
                {RFQ_EMAIL}
              </a>
            </div>
            <div className="footer__row">
              <span>© 2026 Weft Knitworks</span>
              <span>OEM / ODM knitwear for international brands</span>
              <a href="#hero" onClick={goTo('hero')}>
                Back to top
              </a>
            </div>
            {/* CC BY 4.0 attribution for the 3D models */}
            <p className="footer__credits">
              3D models:{' '}
              <a href="https://sketchfab.com/3d-models/vintage-sewing-machine-4f6c74f9f904439b8554078d1be14821" target="_blank" rel="noopener noreferrer">
                “Vintage sewing machine”
              </a>{' '}
              by Halil Kantarci and{' '}
              <a href="https://sketchfab.com/3d-models/tshirt-295368d37851432a90488739d34cd076" target="_blank" rel="noopener noreferrer">
                “TShirt”
              </a>{' '}
              by friendswithkyle, licensed under{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">
                CC BY 4.0
              </a>
              . T-shirt texture replaced with a plain material.
            </p>
          </footer>
        </section>
      </main>

      <RFQDrawer open={rfq.open} request={rfq.request} onClose={closeRFQ} />
    </div>
  );
}
