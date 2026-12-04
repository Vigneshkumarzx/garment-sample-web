/**
 * Minimal CAD measurement blueprint: hairline garment block with
 * Chest / Length / Rib collar dimension lines, or a label spec for packaging.
 * Monochrome, non-scaling 1px strokes, mono annotations.
 */
const HL = { fill: 'none', stroke: 'currentColor', strokeWidth: 1, vectorEffect: 'non-scaling-stroke' };

function Dim({ x1, y1, x2, y2, label, value, side = 'above' }) {
  const vertical = x1 === x2;
  const tick = 5;
  const ticks = vertical
    ? `M${x1 - tick} ${y1}h${tick * 2}M${x2 - tick} ${y2}h${tick * 2}`
    : `M${x1} ${y1 - tick}v${tick * 2}M${x2} ${y2 - tick}v${tick * 2}`;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return (
    <g className="bp__dim">
      <path d={`M${x1} ${y1}L${x2} ${y2}`} {...HL} />
      <path d={ticks} {...HL} />
      {vertical ? (
        <text transform={`translate(${mx + (side === 'right' ? 12 : -12)} ${my}) rotate(-90)`} textAnchor="middle">
          <tspan className="bp__k">{label}</tspan> <tspan className="bp__v">{value}</tspan>
        </text>
      ) : (
        <text x={mx} y={my + (side === 'above' ? -8 : 16)} textAnchor="middle">
          <tspan className="bp__k">{label}</tspan> <tspan className="bp__v">{value}</tspan>
        </text>
      )}
    </g>
  );
}

// tee block geometry per fit (front view, half-width measures from centre x = 150)
const FITS = {
  boxy: { neck: 30, nDrop: 18, sh: 100, shY: 82, slOut: 132, slY: 140, slIn: 112, slIY: 152, arm: 86, armY: 136, hem: 86, hemY: 292 },
  regular: { neck: 28, nDrop: 20, sh: 80, shY: 74, slOut: 122, slY: 140, slIn: 102, slIY: 158, arm: 72, armY: 128, hem: 72, hemY: 302 },
  athletic: { neck: 26, nDrop: 20, sh: 76, shY: 72, slOut: 118, slY: 138, slIn: 98, slIY: 154, arm: 68, armY: 124, hem: 66, hemY: 300 },
};

function TeeBlock({ fit, raglan, m }) {
  const f = FITS[fit];
  const c = 150, top = 60;
  const P = (dx, y) => `${c + dx} ${y}`;
  const side = (s) =>
    [P(s * f.neck, top), P(s * f.sh, f.shY), P(s * f.slOut, f.slY), P(s * f.slIn, f.slIY), P(s * f.arm, f.armY), P(s * f.hem, f.hemY)];
  const R = side(1), L = side(-1);
  const outline = `M${R.join('L')}L${L.slice().reverse().join('L')}`;
  const neck = `M${P(-f.neck, top)}Q${c} ${top + f.nDrop * 2} ${P(f.neck, top)}`;
  const rib = `M${P(-f.neck - 5, top - 2)}Q${c} ${top + f.nDrop * 2 + 12} ${P(f.neck + 5, top - 2)}`;
  const chestY = f.armY + 14;
  return (
    <>
      <path d={outline} {...HL} />
      <path d={neck} {...HL} />
      <path d={rib} {...HL} className="bp__soft" />
      {/* set-in sleeve or raglan seam */}
      {raglan ? (
        <path d={`M${P(-f.neck - 4, top + 6)}L${P(-f.arm, f.armY)}M${P(f.neck + 4, top + 6)}L${P(f.arm, f.armY)}`} {...HL} className="bp__dash" />
      ) : (
        <path d={`M${P(-f.sh, f.shY)}Q${c - f.arm - 6} ${f.armY - 22} ${P(-f.arm, f.armY)}M${P(f.sh, f.shY)}Q${c + f.arm + 6} ${f.armY - 22} ${P(f.arm, f.armY)}`} {...HL} className="bp__dash" />
      )}
      {/* twin-needle hems */}
      <path d={`M${P(-f.hem, f.hemY - 7)}H${c + f.hem}M${P(-f.slIn - 3, f.slIY - 8)}L${P(-f.slOut + 2, f.slY - 6)}M${P(f.slIn + 3, f.slIY - 8)}L${P(f.slOut - 2, f.slY - 6)}`} {...HL} className="bp__dash" />
      {/* centre front */}
      <path d={`M${c} ${top + f.nDrop + 4}V${f.hemY + 10}`} {...HL} className="bp__axis" />

      <Dim x1={c - f.arm} y1={chestY} x2={c + f.arm} y2={chestY} label="CHEST ½" value={m.chest} side="below" />
      <Dim x1={c + f.slOut + 18} y1={top} x2={c + f.slOut + 18} y2={f.hemY} label="LENGTH HPS" value={m.length} side="right" />
      <path d={`M${c} ${top + f.nDrop + 3}V${top - 26}`} {...HL} />
      <circle cx={c} cy={top + f.nDrop + 3} r="2" fill="currentColor" />
      <text x={c} y={top - 32} textAnchor="middle" className="bp__call">
        <tspan className="bp__k">RIB COLLAR</tspan> <tspan className="bp__v">{m.rib}</tspan>
      </text>
    </>
  );
}

function LabelBlock({ m }) {
  // folded centre-fold woven neck label, sewn into the neck tape
  const x = 82, y = 104, w = 156, h = 96;
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx="2" {...HL} />
      <path d={`M${x} ${y + 18}H${x + w}`} {...HL} className="bp__dash" />
      <path d={`M${x + 8} ${y}V${y + h}M${x + w - 8} ${y}V${y + h}`} {...HL} className="bp__soft" />
      <text x={x + w / 2} y={y + 64} textAnchor="middle" className="bp__logo">
        Weft
      </text>
      <text x={x + w / 2} y={y + 12} textAnchor="middle" className="bp__call">
        <tspan className="bp__k">FOLD / SEW-IN</tspan>
      </text>
      {/* hang tag */}
      <rect x="208" y="240" width="52" height="78" rx="3" {...HL} className="bp__soft" />
      <circle cx="234" cy="253" r="4" {...HL} />
      <path d="M234 249C232 232 214 228 200 232" {...HL} className="bp__dash" />
      <Dim x1={x} y1={y - 22} x2={x + w} y2={y - 22} label="WIDTH" value={m.width} />
      <Dim x1={x - 22} y1={y} x2={x - 22} y2={y + h} label="HEIGHT" value={m.height} />
      <Dim x1={x + 8} y1={y + h + 18} x2={x + w - 8} y2={y + h + 18} label="STITCH MARGIN" value={m.margin} side="below" />
    </>
  );
}

export default function Blueprint({ spec, title }) {
  return (
    <svg className="bp" viewBox="0 0 320 340" role="img" aria-label={`Technical blueprint: ${title}`}>
      {spec.block === 'label' ? <LabelBlock m={spec} /> : <TeeBlock fit={spec.block} raglan={spec.raglan} m={spec} />}
      <text x="12" y="330" className="bp__foot">
        {spec.code} · SCALE 1:10 · CM
      </text>
    </svg>
  );
}
