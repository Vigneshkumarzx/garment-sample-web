import { useEffect, useRef, useState } from 'react';
import { FABRICS, VOLUMES, EMBELLISHMENTS, PRICE_BASIS, RFQ_EMAIL } from '../content.js';

const MODES = [
  { id: 'quote', label: 'Bulk quote' },
  { id: 'kit', label: 'Swatch kit' },
  { id: 'audit', label: 'Factory audit' },
];

const TITLES = {
  quote: { h: 'Request a bulk quote', p: 'Send your spec or tech pack. A merchandiser replies with pricing, MOQ and a sampling plan.' },
  kit: { h: 'Request a sample swatch kit', p: 'Physical fabric swatches across weights and finishes, shipped to your design team.' },
  audit: { h: 'Book a factory audit', p: 'Walk the knitting, dyeing, cutting and sewing floors on site or over live video.' },
};

const MAX_FILE_MB = 25;
const ENDPOINT = import.meta.env.VITE_RFQ_ENDPOINT;

const initialForm = (req = {}) => ({
  fabric: req.fabric || FABRICS[0].id,
  gsm: req.gsm || 220,
  qty: VOLUMES[0],
  customs: req.customs || [],
  priceBasis: PRICE_BASIS[0],
  targetPrice: '',
  exFactory: '',
  kitFabrics: req.fabric ? [req.fabric] : [],
  auditType: 'onsite',
  auditDate: '',
  name: '',
  company: '',
  email: '',
  country: '',
  notes: '',
});

export default function RFQDrawer({ open, request, onClose }) {
  const panel = useRef(null);
  const firstField = useRef(null);
  const returnFocus = useRef(null);
  const drag = useRef(null);
  const [mode, setMode] = useState('quote');
  const [form, setForm] = useState(initialForm);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [over, setOver] = useState(false);

  // reset to the trigger's context every time the drawer opens
  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement;
    setMode(request?.mode || 'quote');
    setForm(initialForm(request));
    setErrors({});
    setStatus('idle');
    const t = setTimeout(() => firstField.current?.focus({ preventScroll: true }), 80);
    return () => clearTimeout(t);
  }, [open, request]);

  useEffect(() => {
    if (open) return;
    returnFocus.current?.focus?.({ preventScroll: true });
  }, [open]);

  // Escape + focus trap
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const nodes = panel.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), textarea, select, [tabindex="0"]'
      );
      const list = [...nodes].filter((n) => n.offsetParent !== null);
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // ── Drag to dismiss (bottom sheet on touch / narrow screens) ──
  const onDragStart = (e) => {
    if (window.innerWidth >= 768) return;
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 };
    panel.current.style.transition = 'none';
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onDragMove = (e) => {
    if (!drag.current) return;
    const raw = e.clientY - drag.current.y;
    // follow the finger 1:1 downward, resist upward like rubber
    const dy = raw > 0 ? raw : -Math.sqrt(-raw) * 2;
    drag.current.dy = raw;
    panel.current.style.transform = `translate3d(0, ${dy}px, 0)`;
  };
  const onDragEnd = () => {
    if (!drag.current) return;
    const { dy, t } = drag.current;
    const velocity = dy / Math.max(performance.now() - t, 1);
    drag.current = null;
    panel.current.style.transition = '';
    panel.current.style.transform = '';
    if (dy > panel.current.offsetHeight * 0.25 || velocity > 0.6) onClose();
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggle = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const addFiles = (list) => {
    const next = [...list].filter((f) => f.size <= MAX_FILE_MB * 1024 * 1024);
    if (next.length < list.length) setErrors((er) => ({ ...er, files: `Files over ${MAX_FILE_MB} MB were skipped.` }));
    else setErrors(({ files: _drop, ...er }) => er);
    setFiles((cur) => [...cur, ...next].slice(0, 5));
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = 'Add your name.';
    if (!form.company.trim()) er.company = 'Add your brand or company.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Use a work email like name@brand.com.';
    if (mode === 'kit' && !form.country.trim()) er.country = 'Add the country we ship the kit to.';
    if (mode === 'kit' && form.kitFabrics.length === 0) er.kitFabrics = 'Pick at least one fabric.';
    if (mode === 'audit' && !form.auditDate) er.auditDate = 'Pick a preferred week.';
    if (mode === 'quote' && form.targetPrice && !/^\d+(\.\d{1,2})?$/.test(form.targetPrice.trim()))
      er.targetPrice = 'Use a price like 3.80.';
    setErrors(er);
    const firstBad = Object.keys(er)[0];
    if (firstBad) panel.current.querySelector(`[name="${firstBad}"]`)?.focus();
    return !firstBad;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (!ENDPOINT) {
      setStatus(import.meta.env.DEV ? 'demo' : 'unwired');
      return;
    }
    setStatus('sending');
    const data = new FormData();
    data.append('mode', mode);
    Object.entries(form).forEach(([k, v]) => data.append(k, Array.isArray(v) ? v.join(', ') : v));
    files.forEach((f) => data.append('techpack', f));
    try {
      const res = await fetch(ENDPOINT, { method: 'POST', body: data });
      setStatus(res.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
    }
  };

  const fabricName = FABRICS.find((f) => f.id === form.fabric)?.name;
  const summary =
    mode === 'quote'
      ? `${fabricName} · ${form.gsm} GSM · ${form.qty}`
      : mode === 'kit'
        ? `${form.kitFabrics.length || 'No'} fabric${form.kitFabrics.length === 1 ? '' : 's'} selected`
        : `${form.auditType === 'onsite' ? 'On-site visit' : 'Live video walk-through'}`;

  const done = status === 'sent' || status === 'demo';

  return (
    <div className={`rfq ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open ? '' : undefined}>
      <div className="rfq__overlay" onClick={onClose} />
      <aside
        ref={panel}
        className="rfq__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rfq-title"
      >
        <div
          className="rfq__grab"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <span className="rfq__handle" aria-hidden="true" />
          <header className="rfq__head">
            <div>
              <p className="eyebrow">RFQ &amp; tech pack</p>
              <h2 id="rfq-title" className="rfq__title">
                {TITLES[mode].h}
              </h2>
            </div>
            <button type="button" className="rfq__close" onClick={onClose} aria-label="Close">
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </header>
        </div>

        {done ? (
          <div className="rfq__done">
            <span className="rfq__tick" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 22 22">
                <path d="M5 11.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </span>
            {status === 'sent' ? (
              <>
                <h3>Request received</h3>
                <p>
                  A merchandiser will reply to <strong>{form.email}</strong> within one working day.
                </p>
              </>
            ) : (
              <>
                <h3>Demo mode: nothing was sent</h3>
                <p>
                  The form validated. Set <code>VITE_RFQ_ENDPOINT</code> to post requests and tech packs to your CRM.
                </p>
              </>
            )}
            <button type="button" className="btn btn--dark" onClick={onClose}>
              Back to the site
            </button>
          </div>
        ) : (
          <form className="rfq__form" onSubmit={submit} noValidate>
            <div className="rfq__body">
              <p className="rfq__lede">{TITLES[mode].p}</p>

              <div className="seg" role="radiogroup" aria-label="Request type">
                {MODES.map((m, i) => (
                  <button
                    type="button"
                    key={m.id}
                    ref={i === 0 ? firstField : undefined}
                    role="radio"
                    aria-checked={mode === m.id}
                    className={`seg__item ${mode === m.id ? 'is-active' : ''}`}
                    onClick={() => setMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {mode === 'quote' && (
                <>
                  <fieldset className="field">
                    <legend>Fabric construction</legend>
                    <div className="chips">
                      {FABRICS.map((f) => (
                        <label key={f.id} className={`chip ${form.fabric === f.id ? 'is-on' : ''}`}>
                          <input type="radio" name="fabric" value={f.id} checked={form.fabric === f.id} onChange={set('fabric')} />
                          {f.name}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="field">
                    <label htmlFor="rfq-gsm" className="field__row">
                      <span>Fabric weight</span>
                      <output htmlFor="rfq-gsm" className="field__val">
                        {form.gsm} GSM
                      </output>
                    </label>
                    <input
                      id="rfq-gsm"
                      type="range"
                      min="160"
                      max="320"
                      step="10"
                      value={form.gsm}
                      onChange={set('gsm')}
                      style={{ '--p': `${((form.gsm - 160) / 160) * 100}%` }}
                    />
                    <div className="field__scale" aria-hidden="true">
                      <span>160</span>
                      <span>240</span>
                      <span>320</span>
                    </div>
                  </div>

                  <fieldset className="field">
                    <legend>Order volume tier</legend>
                    <div className="chips">
                      {VOLUMES.map((q) => (
                        <label key={q} className={`chip ${form.qty === q ? 'is-on' : ''}`}>
                          <input type="radio" name="qty" value={q} checked={form.qty === q} onChange={set('qty')} />
                          {q}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="field">
                    <legend>Embellishment</legend>
                    <div className="chips">
                      {EMBELLISHMENTS.map((c) => (
                        <label key={c} className={`chip chip--check ${form.customs.includes(c) ? 'is-on' : ''}`}>
                          <input type="checkbox" checked={form.customs.includes(c)} onChange={() => toggle('customs', c)} />
                          {c}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="field">
                    <legend>Commercial terms</legend>
                    <div className="seg seg--inline" role="radiogroup" aria-label="Price basis">
                      {PRICE_BASIS.map((b) => (
                        <button
                          type="button"
                          key={b}
                          role="radio"
                          aria-checked={form.priceBasis === b}
                          className={`seg__item ${form.priceBasis === b ? 'is-active' : ''}`}
                          onClick={() => setForm((f) => ({ ...f, priceBasis: b }))}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                    <div className="field-grid">
                      <div className="field">
                        <label className="field__label" htmlFor="rfq-price">
                          Target {form.priceBasis} price <span className="field__opt">USD / pc, optional</span>
                        </label>
                        <div className="input-wrap">
                          <span aria-hidden="true">$</span>
                          <input
                            id="rfq-price"
                            name="targetPrice"
                            className="input"
                            inputMode="decimal"
                            placeholder="3.80"
                            value={form.targetPrice}
                            onChange={set('targetPrice')}
                            aria-invalid={!!errors.targetPrice}
                          />
                        </div>
                        {errors.targetPrice && <p className="field__err">{errors.targetPrice}</p>}
                      </div>
                      <div className="field">
                        <label className="field__label" htmlFor="rfq-exf">
                          Ex-factory date <span className="field__opt">target</span>
                        </label>
                        <input id="rfq-exf" name="exFactory" type="date" className="input" value={form.exFactory} onChange={set('exFactory')} />
                      </div>
                    </div>
                  </fieldset>

                  <div className="field">
                    <span className="field__label" id="rfq-files-label">
                      Tech pack
                    </span>
                    <label
                      className={`drop ${over ? 'is-over' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setOver(true);
                      }}
                      onDragLeave={() => setOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setOver(false);
                        addFiles(e.dataTransfer.files);
                      }}
                    >
                      <input
                        type="file"
                        name="files"
                        multiple
                        accept=".pdf,.ai,.zip,.xlsx,.xls,.png,.jpg"
                        aria-labelledby="rfq-files-label"
                        onChange={(e) => addFiles(e.target.files)}
                      />
                      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M10 13V3M6 7l4-4 4 4M3 13v3h14v-3" fill="none" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                      <span>
                        <strong>Drop files or browse</strong>
                        <small>PDF, AI, XLSX or ZIP · up to {MAX_FILE_MB} MB each</small>
                      </span>
                    </label>
                    {files.length > 0 && (
                      <ul className="files">
                        {files.map((f, i) => (
                          <li key={`${f.name}-${i}`}>
                            <span>{f.name}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${f.name}`}
                              onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))}
                            >
                              Remove
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    {errors.files && <p className="field__err">{errors.files}</p>}
                  </div>
                </>
              )}

              {mode === 'kit' && (
                <fieldset className="field">
                  <legend>Fabrics in the kit</legend>
                  <div className="chips">
                    {FABRICS.map((f) => (
                      <label key={f.id} className={`chip chip--check ${form.kitFabrics.includes(f.id) ? 'is-on' : ''}`}>
                        <input
                          type="checkbox"
                          name="kitFabrics"
                          checked={form.kitFabrics.includes(f.id)}
                          onChange={() => toggle('kitFabrics', f.id)}
                        />
                        {f.name}
                      </label>
                    ))}
                  </div>
                  {errors.kitFabrics && <p className="field__err">{errors.kitFabrics}</p>}
                </fieldset>
              )}

              {mode === 'audit' && (
                <>
                  <fieldset className="field">
                    <legend>Audit format</legend>
                    <div className="chips">
                      {[
                        ['onsite', 'On-site visit'],
                        ['video', 'Live video walk-through'],
                      ].map(([id, label]) => (
                        <label key={id} className={`chip ${form.auditType === id ? 'is-on' : ''}`}>
                          <input type="radio" name="auditType" value={id} checked={form.auditType === id} onChange={set('auditType')} />
                          {label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="field">
                    <label className="field__label" htmlFor="rfq-date">
                      Preferred week
                    </label>
                    <input id="rfq-date" name="auditDate" type="date" className="input" value={form.auditDate} onChange={set('auditDate')} aria-invalid={!!errors.auditDate} />
                    {errors.auditDate && <p className="field__err">{errors.auditDate}</p>}
                  </div>
                </>
              )}

              <div className="field-grid">
                {[
                  ['name', 'Full name', 'text', 'name'],
                  ['company', 'Brand / company', 'text', 'organization'],
                  ['email', 'Work email', 'email', 'email'],
                  ['country', mode === 'kit' ? 'Ship to (country)' : 'Country', 'text', 'country-name'],
                ].map(([key, label, type, ac]) => (
                  <div className="field" key={key}>
                    <label className="field__label" htmlFor={`rfq-${key}`}>
                      {label}
                    </label>
                    <input
                      id={`rfq-${key}`}
                      name={key}
                      type={type}
                      autoComplete={ac}
                      className="input"
                      value={form[key]}
                      onChange={set(key)}
                      aria-invalid={!!errors[key]}
                      aria-describedby={errors[key] ? `rfq-${key}-err` : undefined}
                    />
                    {errors[key] && (
                      <p className="field__err" id={`rfq-${key}-err`}>
                        {errors[key]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="field">
                <label className="field__label" htmlFor="rfq-notes">
                  Notes <span className="field__opt">optional</span>
                </label>
                <textarea id="rfq-notes" className="input" rows="3" value={form.notes} onChange={set('notes')} />
              </div>

              {(status === 'error' || status === 'unwired') && (
                <p className="field__err rfq__err" role="alert">
                  {status === 'error' ? 'The request did not go through. Try again, or email ' : 'Online requests are not connected yet. Email '}
                  <a href={`mailto:${RFQ_EMAIL}`}>{RFQ_EMAIL}</a>.
                </p>
              )}
            </div>

            <footer className="rfq__foot">
              <span className="rfq__summary">{summary}</span>
              <button type="submit" className="btn btn--dark" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : mode === 'quote' ? 'Send RFQ' : mode === 'kit' ? 'Request kit' : 'Request audit'}
              </button>
            </footer>
          </form>
        )}
      </aside>
    </div>
  );
}
