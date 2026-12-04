import { useEffect, useRef } from 'react';

/**
 * Procedural macro fabric swatch (Canvas 2D, no images).
 * Each structure is drawn yarn by yarn with tube shading, then lit as one
 * piece of cloth under a soft raking key light.
 *   terry  — heavy French terry loop-back
 *   jersey — fine single-jersey face (interlocking V stitches)
 *   pique  — piqué honeycomb mesh
 *   satin  — woven satin damask neck label
 */

// deterministic random so every render (and every resize) draws the same cloth
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// k < 0 darkens toward black, k > 0 lightens toward white
function tone([r, g, b], k, a = 1) {
  const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `rgba(${f(r)}, ${f(g)}, ${f(b)}, ${a})`;
}

/** A yarn segment as a shaded capsule along its local y axis. */
function yarnLeg(ctx, rgb, rx, ry, jitter, rand) {
  const g = ctx.createLinearGradient(-rx, 0, rx, 0);
  g.addColorStop(0, tone(rgb, -0.55 + jitter));
  g.addColorStop(0.32, tone(rgb, 0.02 + jitter));
  g.addColorStop(0.5, tone(rgb, 0.16 + jitter));
  g.addColorStop(1, tone(rgb, -0.6 + jitter));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  // ply twist
  ctx.strokeStyle = tone(rgb, -0.5, 0.22);
  ctx.lineWidth = Math.max(1, rx * 0.12);
  for (let k = -ry * 0.8; k < ry * 0.8; k += rx * 0.55) {
    ctx.beginPath();
    ctx.moveTo(-rx * 0.8, k + rx * 0.35);
    ctx.lineTo(rx * 0.8, k - rx * 0.35);
    ctx.stroke();
  }
  // stray fibres
  ctx.strokeStyle = tone(rgb, 0.35, 0.28);
  ctx.lineWidth = Math.max(0.6, rx * 0.05);
  for (let k = 0; k < 3; k++) {
    const y = (rand() - 0.5) * ry * 1.6;
    ctx.beginPath();
    ctx.moveTo((rand() - 0.5) * rx, y);
    ctx.lineTo((rand() - 0.5) * rx * 3.2, y + (rand() - 0.5) * rx * 2);
    ctx.stroke();
  }
}

function drawJersey(ctx, W, H, rgb, rand) {
  ctx.fillStyle = tone(rgb, -0.62);
  ctx.fillRect(0, 0, W, H);
  const w = W / 13;
  const h = w * 1.05;
  for (let y = -h; y < H + h; y += h * 0.74) {
    for (let x = -w; x < W + w; x += w) {
      const j = (rand() - 0.5) * 0.08;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(x + s * w * 0.23 + (rand() - 0.5) * w * 0.04, y);
        ctx.rotate(s * 0.4);
        yarnLeg(ctx, rgb, w * 0.2, h * 0.6, j, rand);
        ctx.restore();
      }
    }
  }
}

function drawTerry(ctx, W, H, rgb, rand) {
  ctx.fillStyle = tone(rgb, -0.7);
  ctx.fillRect(0, 0, W, H);
  const r = W / 24;
  // ground yarns between loop rows
  ctx.lineCap = 'round';
  for (let y = 0; y < H + r; y += r * 1.55) {
    ctx.strokeStyle = tone(rgb, -0.35, 0.9);
    ctx.lineWidth = r * 0.42;
    ctx.beginPath();
    for (let x = -r; x < W + r; x += r * 0.5) ctx.lineTo(x, y + r * 0.62 + Math.sin(x / r) * r * 0.12);
    ctx.stroke();
  }
  let row = 0;
  for (let y = -r; y < H + r * 2; y += r * 1.55, row++) {
    for (let x = -r + (row % 2) * r * 0.9; x < W + r; x += r * 1.8) {
      ctx.save();
      ctx.translate(x + (rand() - 0.5) * r * 0.35, y + (rand() - 0.5) * r * 0.3);
      ctx.rotate((rand() - 0.5) * 0.5);
      const s = 0.85 + rand() * 0.3;
      ctx.scale(s, s);
      const loop = () => {
        ctx.beginPath();
        ctx.moveTo(-r * 0.62, r * 0.75);
        ctx.lineTo(-r * 0.62, 0);
        ctx.arc(0, 0, r * 0.62, Math.PI, 0);
        ctx.lineTo(r * 0.62, r * 0.75);
      };
      const j = (rand() - 0.5) * 0.1;
      // tube shading in three passes: core shadow, body, highlight riding the crown
      loop();
      ctx.strokeStyle = tone(rgb, -0.6 + j);
      ctx.lineWidth = r * 0.5;
      ctx.stroke();
      loop();
      ctx.strokeStyle = tone(rgb, 0.04 + j);
      ctx.lineWidth = r * 0.34;
      ctx.stroke();
      ctx.save();
      ctx.translate(-r * 0.05, -r * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, Math.PI * 1.08, Math.PI * 1.75);
      ctx.strokeStyle = tone(rgb, 0.32 + j, 0.85);
      ctx.lineWidth = r * 0.12;
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
  }
}

function drawPique(ctx, W, H, rgb, rand) {
  ctx.fillStyle = tone(rgb, -0.66);
  ctx.fillRect(0, 0, W, H);
  const rx = W / 15;
  const ry = rx * 0.78;
  let row = 0;
  for (let y = -ry; y < H + ry * 2; y += ry * 1.72, row++) {
    for (let x = -rx + (row % 2) * rx * 1.08; x < W + rx * 2; x += rx * 2.16) {
      const j = (rand() - 0.5) * 0.08;
      ctx.save();
      ctx.translate(x, y);
      // raised tuck ring
      const ring = ctx.createRadialGradient(-rx * 0.25, -ry * 0.3, rx * 0.2, 0, 0, rx * 1.05);
      ring.addColorStop(0, tone(rgb, 0.22 + j));
      ring.addColorStop(0.55, tone(rgb, 0.0 + j));
      ring.addColorStop(1, tone(rgb, -0.55 + j));
      ctx.fillStyle = ring;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.98, ry * 0.98, 0, 0, Math.PI * 2);
      ctx.fill();
      // the mesh opening: a deep pit with a lit lower lip
      const pit = ctx.createRadialGradient(0, -ry * 0.12, 0, 0, 0, rx * 0.5);
      pit.addColorStop(0, tone(rgb, -0.88));
      pit.addColorStop(0.75, tone(rgb, -0.72));
      pit.addColorStop(1, tone(rgb, -0.3, 0));
      ctx.fillStyle = pit;
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.04, rx * 0.46, ry * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tone(rgb, 0.3 + j, 0.55);
      ctx.lineWidth = rx * 0.06;
      ctx.beginPath();
      ctx.ellipse(0, ry * 0.04, rx * 0.5, ry * 0.44, 0, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      // fine jersey grain on the ring
      ctx.strokeStyle = tone(rgb, -0.45, 0.25);
      ctx.lineWidth = Math.max(0.8, rx * 0.04);
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 9) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rx * 0.58, Math.sin(a) * ry * 0.58);
        ctx.lineTo(Math.cos(a + 0.12) * rx * 0.92, Math.sin(a + 0.12) * ry * 0.92);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawSatin(ctx, W, H, rgb, rand) {
  // weft-faced damask: the logo is woven in cream floats on a terracotta warp satin
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const m = mask.getContext('2d');
  m.fillStyle = '#000';
  m.fillRect(0, 0, W, H);
  m.fillStyle = '#fff';
  m.textAlign = 'center';
  m.textBaseline = 'middle';
  m.font = `italic 400 ${Math.round(H * 0.42)}px "Instrument Serif", "Times New Roman", serif`;
  m.fillText('Weft', W * 0.5, H * 0.47);
  const md = m.getImageData(0, 0, W, H).data;
  const inLogo = (x, y) => {
    const xi = Math.min(W - 1, Math.max(0, Math.round(x)));
    const yi = Math.min(H - 1, Math.max(0, Math.round(y)));
    return md[(yi * W + xi) * 4] > 127;
  };

  const cream = [242, 232, 214];
  ctx.fillStyle = tone(rgb, -0.4);
  ctx.fillRect(0, 0, W, H);
  const u = W / 240; // one end
  const rowH = u * 1.25;
  let row = 0;
  for (let y = 0; y < H + rowH; y += rowH, row++) {
    const shift = (row * 2) % 5; // 5-end satin step
    for (let x = -5 * u + shift * u; x < W + 5 * u; x += 5 * u) {
      const cx = x + 2 * u, cy = y + rowH / 2;
      const logo = inLogo(cx, cy);
      const base = logo ? cream : rgb;
      const len = 4.85 * u;
      const g = ctx.createLinearGradient(0, y, 0, y + rowH);
      g.addColorStop(0, tone(base, -0.22));
      g.addColorStop(0.45, tone(base, logo ? 0.1 : 0.08));
      g.addColorStop(1, tone(base, -0.3));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x, y + rowH * 0.06, len, rowH * 0.88, rowH * 0.44);
      ctx.fill();
    }
  }
  // satin sheen: a broad anisotropic highlight band
  const sheen = ctx.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0.2, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.42, 'rgba(255,240,225,0.22)');
  sheen.addColorStop(0.5, 'rgba(255,245,235,0.42)');
  sheen.addColorStop(0.6, 'rgba(255,240,225,0.18)');
  sheen.addColorStop(0.8, 'rgba(255,255,255,0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // folded selvedge + lockstitch where the label is sewn into the neck tape
  for (const x of [W * 0.07, W * 0.93]) {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = u * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
    for (let y = rand() * u * 6; y < H; y += u * 6) {
      const g = ctx.createLinearGradient(x - u, 0, x + u, 0);
      g.addColorStop(0, tone(cream, -0.4));
      g.addColorStop(0.5, tone(cream, 0.1));
      g.addColorStop(1, tone(cream, -0.45));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x - u * 0.9, y, u * 1.8, u * 4, u * 0.9);
      ctx.fill();
    }
  }
}

const DRAW = { jersey: drawJersey, terry: drawTerry, pique: drawPique, satin: drawSatin };

function render(canvas, type, color) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.max(1, Math.round(rect.width * dpr));
  const H = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width === W && canvas.height === H && canvas.dataset.drawn === `${type}${color}`) return;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const rgb = hexToRgb(color);
  const rand = rng(type.length * 9973 + rgb[0] * 31 + rgb[1]);
  DRAW[type](ctx, W, H, rgb, rand);

  // one raking key light across the whole swatch, falling off into the corner
  const key = ctx.createRadialGradient(W * 0.22, H * 0.12, 0, W * 0.22, H * 0.12, Math.hypot(W, H) * 0.95);
  key.addColorStop(0, 'rgba(255, 248, 236, 0.16)');
  key.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
  key.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  ctx.fillStyle = key;
  ctx.fillRect(0, 0, W, H);
  canvas.dataset.drawn = `${type}${color}`;
}

export default function FabricSwatch({ type, color, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    let raf = 0;
    const draw = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => render(canvas, type, color));
    };
    // the damask logo needs the serif face before it is woven
    (document.fonts?.ready ?? Promise.resolve()).then(draw);
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [type, color]);
  return <canvas ref={ref} className="swatch-canvas" role="img" aria-label={label} />;
}
