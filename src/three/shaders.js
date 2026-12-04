// Procedural cotton fabric: GPU-displaced cloth surface + micro-weave shading.
// Everything is generated in code. No textures, no models.

const noise = /* glsl */ `
vec3 mod289(vec3 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x){ return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x){ return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }

// Ashima / Stefan Gustavson 3D simplex noise
float snoise(vec3 v){
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g  = step(x0.yzx, x0.xyz);
  vec3 l  = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x  = x_ * ns.x + ns.yyyy;
  vec4 y  = y_ * ns.x + ns.yyyy;
  vec4 h  = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform vec2  uMouse;
uniform float uMouseStrength;
uniform vec2  uMouseDir;
uniform vec2  uRippleOrigin;
uniform float uRippleTime;
uniform float uRippleSpeed;
uniform float uStrip;  // 0 = sheet, 1 = narrow strip feeding the sewing machine
uniform float uFeed;   // fabric advance under the presser foot

varying vec2  vUv;
varying vec2  vStrip;
varying vec2  vLocal;
varying vec3  vViewPos;
varying vec3  vNormalV;
varying vec3  vTanU;
varying vec3  vTanV;
varying float vFold;

${noise}

// Height field of the cloth (local plane space, z = displacement)
float field(vec2 p){
  float t = uTime * 0.11;

  // large, slow zero-gravity folds
  vec2 q = p * 0.42 + vec2(snoise(vec3(p * 0.2, t * 0.6)) * 0.6);
  float h = snoise(vec3(q, t)) * 0.42;
  // secondary drape
  h += snoise(vec3(p * 0.95 + 4.7, t * 1.35)) * 0.12;
  // long breathing swell travelling across the sheet
  h += sin(p.x * 1.4 + p.y * 0.5 + uTime * 0.45) * 0.05;
  h *= uAmp;

  // cursor: soft "touch" depression + wind-blown wake
  vec2  dm = p - uMouse;
  float rm = length(dm);
  float fall = exp(-rm * rm * 4.0);
  h -= uMouseStrength * 0.14 * fall;
  h += uMouseStrength * 0.04 * sin(rm * 13.0 - uTime * 4.5) * exp(-rm * 2.2);
  h += uMouseStrength * 0.07 * dot(normalize(dm + 1e-4), uMouseDir) * fall;

  // dye-infusion ripple ring
  float front = uRippleTime * uRippleSpeed;
  float dr = length(p - uRippleOrigin) - front;
  h += 0.09 * exp(-dr * dr * 6.0) * sin(dr * 10.0) * exp(-uRippleTime * 0.38);

  return h;
}

void main(){
  vec2 p = position.xy;
  // stage 3: the sheet narrows into a strip; cloth coords travel with the feed
  vec2 pp = p * vec2(mix(1.0, 0.5, uStrip), mix(1.0, 0.085, uStrip));
  vec2 c  = mix(p, pp - vec2(uFeed, 0.0), uStrip);
  // the strip lies flat on the needle plate and relaxes into folds away from it
  float flatten = mix(1.0, 0.2 + 0.8 * smoothstep(0.12, 1.1, abs(pp.x)), uStrip);
  float e = 0.02;
  float h  = field(c) * flatten;
  float hx = field(c + vec2(e, 0.0)) * flatten;
  float hy = field(c + vec2(0.0, e)) * flatten;
  float dx = (hx - h) / e;
  float dy = (hy - h) / e;

  vec3 n = normalize(vec3(-dx, -dy, 1.0));
  vec4 mv = modelViewMatrix * vec4(pp, h, 1.0);

  vViewPos = mv.xyz;
  vNormalV = normalize(normalMatrix * n);
  vTanU    = normalize(normalMatrix * normalize(vec3(1.0, 0.0, dx)));
  vTanV    = normalize(normalMatrix * normalize(vec3(0.0, 1.0, dy)));
  vUv    = uv;
  vLocal = c;
  vStrip = pp;
  vFold  = h;

  gl_Position = projectionMatrix * mv;
}
`;

export const fragmentShader = /* glsl */ `
#define PI 3.14159265359

uniform float uTime;
uniform vec3  uColorA;
uniform vec3  uColorB;
uniform vec2  uRippleOrigin;
uniform float uRippleTime;
uniform float uRippleSpeed;
uniform float uThreads;
uniform float uDetail;
uniform float uOpacity;
uniform float uSheenAmt; // bio-silicone: smoother, glossier hand
uniform float uFuzzAmt;  // bio-enzyme: matte, polished fibre
uniform float uMottle;   // pigment wash: uneven, washed-down shade
uniform float uScan;
uniform float uStrip;
uniform float uFeed;
varying vec2  vStrip;     // stage 3: dark-room optical QC inspection (0..1)

varying vec2  vUv;
varying vec2  vLocal;
varying vec3  vViewPos;
varying vec3  vNormalV;
varying vec3  vTanU;
varying vec3  vTanV;
varying float vFold;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// Screen-space derivative bump mapping (Mikkelsen)
vec3 perturb(vec3 pos, vec3 N, float height, float scale){
  vec3 sS = dFdx(pos), sT = dFdy(pos);
  vec3 r1 = cross(sT, N), r2 = cross(N, sS);
  float det = dot(sS, r1);
  float dBs = dFdx(height) * scale;
  float dBt = dFdy(height) * scale;
  vec3 grad = sign(det) * (dBs * r1 + dBt * r2);
  return normalize(abs(det) * N - grad);
}

void main(){
  vec3 N = normalize(vNormalV);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vViewPos);

  // ---------- plain weave: warp (vertical) over/under weft (horizontal) ----------
  vec2 g = vLocal * uThreads;
  vec2 cell = floor(g);
  vec2 f = fract(g);

  float warpLift = 0.5 + 0.5 * sin(PI * (g.y + cell.x));
  float weftLift = 0.5 + 0.5 * sin(PI * (g.x + cell.y + 1.0));

  // ply twist + slub irregularity of ring-spun yarn
  float twistW = 0.5 + 0.5 * sin((g.y * 5.0 - f.x * 2.2) * PI);
  float twistF = 0.5 + 0.5 * sin((g.x * 5.0 - f.y * 2.2) * PI);
  float slubW  = vnoise(vec2(cell.x * 7.31, g.y * 0.45));
  float slubF  = vnoise(vec2(g.x * 0.45, cell.y * 5.17));
  float widthW = 0.82 + 0.18 * slubW;
  float widthF = 0.82 + 0.18 * slubF;

  float profW = sin(clamp((f.x - 0.5) / widthW + 0.5, 0.0, 1.0) * PI);
  float profF = sin(clamp((f.y - 0.5) / widthF + 0.5, 0.0, 1.0) * PI);
  float warpH = pow(profW, 0.55) * (0.3 + 0.7 * warpLift) * (0.86 + 0.14 * twistW);
  float weftH = pow(profF, 0.55) * (0.3 + 0.7 * weftLift) * (0.86 + 0.14 * twistF);

  float isWarp = step(weftH, warpH);
  float h = max(warpH, weftH);

  // loose surface fibres (fuzz) running along the top thread
  vec2 along = mix(vec2(g.x * 14.0, g.y * 1.6), vec2(g.x * 1.6, g.y * 14.0), isWarp);
  float fuzz = vnoise(along + cell * 3.1);

  // fade micro-geometry when sub-pixel (anti-aliasing) and by scroll-driven detail
  vec2 w = fwidth(g);
  float aa = 1.0 - smoothstep(0.22, 0.75, max(w.x, w.y));
  float detail = aa * uDetail;

  vec3 Nb = perturb(vViewPos, N, h * detail, 0.315 / uThreads);
  vec3 T  = normalize(mix(vTanU, vTanV, isWarp));

  // ---------- dye infusion: colour front travels with the ripple ----------
  float dist  = length(vLocal - uRippleOrigin);
  float front = uRippleTime * uRippleSpeed;
  float m = 1.0 - smoothstep(front - 0.45, front, dist);
  vec3 base = mix(uColorA, uColorB, m);
  // natural dye unevenness
  base *= 0.965 + 0.07 * vnoise(vLocal * 2.3 + 11.0);
  // pigment wash: lighter crests, darker pooled valleys
  float wash = vnoise(vLocal * 1.6 + 3.0) * 0.6 + vnoise(vLocal * 5.0) * 0.4;
  base = mix(base, base * (0.78 + 0.5 * wash) + vec3(0.05), uMottle * 0.55);

  // ---------- lighting (view space) ----------
  vec3 L1 = normalize(vec3(-0.45, 0.85, 0.55));
  vec3 L2 = normalize(vec3(0.75, 0.15, 0.45));
  float wrap = 0.32;
  float d1 = max((dot(Nb, L1) + wrap) / (1.0 + wrap), 0.0);
  float d2 = max((dot(Nb, L2) + wrap) / (1.0 + wrap), 0.0);

  // subsurface translucency: light bleeding through thin cotton
  vec3 sssTint = base * vec3(1.08, 0.97, 0.9) + vec3(0.035, 0.018, 0.0);
  float trans = pow(clamp(dot(V, -normalize(L1 + Nb * 0.45)), 0.0, 1.0), 2.5);
  float thin  = 1.0 - clamp(abs(dot(N, V)), 0.0, 1.0);

  // sheen: grazing-angle velvet lobe + Kajiya-Kay anisotropic thread highlight
  float NoV = clamp(dot(Nb, V), 0.0, 1.0);
  float sheen = pow(1.0 - NoV, 4.0);
  vec3 H = normalize(L1 + V);
  float TH = dot(T, H);
  float aniso = pow(sqrt(max(1.0 - TH * TH, 0.0)), 70.0) * smoothstep(-0.1, 0.4, dot(Nb, L1));
  vec3 H2 = normalize(L2 + V);
  float TH2 = dot(T, H2);
  float aniso2 = pow(sqrt(max(1.0 - TH2 * TH2, 0.0)), 50.0) * smoothstep(-0.1, 0.4, dot(Nb, L2));

  float fold = smoothstep(-0.4, 0.32, vFold);
  float ao = mix(1.0, 0.565 + 0.435 * h, detail);
  ao *= mix(1.0, 0.94 + 0.1 * fuzz, detail * uFuzzAmt);

  vec3 sheenCol = mix(base, vec3(1.0), 0.65);
  vec3 sun = vec3(1.0, 0.975, 0.93); // warm, sunlit key
  vec3 col = base * (0.36 + d1 * 0.74 * sun + d2 * 0.2) * ao;
  col *= mix(0.84, 1.04, fold);
  col += sssTint * trans * (0.28 + 0.4 * thin) * (0.6 + 0.4 * fold);
  col += sheenCol * sheen * 0.32 * uSheenAmt;
  col += uSheenAmt * sheenCol * (aniso * 0.2 + aniso2 * 0.08) * mix(0.55, 1.0, h * detail + (1.0 - detail));

  // glint riding the dye wave front
  float glint = exp(-pow(dist - front, 2.0) * 10.0) * exp(-uRippleTime * 0.3);
  col += sheenCol * glint * 0.18;

  // ---------- stage 3: dark-room laser QC scanner ----------
  if (uScan > 0.001) {
    // the room goes dark: fabric reads only by a cool rim and whatever the laser touches
    vec3 dark = base * (0.022 + 0.055 * d1) * ao;
    dark += vec3(0.55, 0.68, 0.8) * pow(1.0 - NoV, 3.0) * 0.1;
    dark += sheenCol * aniso * 0.03;

    // beam sweeps across the sheet and back, slightly skewed like a gantry scanner
    // sweep stays on the left of the composition, clear of the pillar column
    float beamX = -0.9 + sin(uTime * 0.42) * 1.9;
    float dBeam = (vLocal.x + vLocal.y * 0.22) - beamX;
    float core  = exp(-dBeam * dBeam * 1400.0);
    float halo  = exp(-dBeam * dBeam * 26.0);
    float lead  = exp(-pow(dBeam - 0.05 * sign(cos(uTime * 0.42)), 2.0) * 500.0); // cyan leading edge
    vec3 amber = vec3(1.0, 0.6, 0.22);
    vec3 cyan  = vec3(0.32, 0.88, 1.0);

    // micro-tension: grazing laser light rakes the knit relief and fold slopes
    float slope = 1.0 - clamp(N.z * 0.5 + 0.5, 0.0, 1.0);
    float relief = mix(0.55, 1.0, h * detail + (1.0 - detail));
    dark += amber * halo * (0.22 + 0.5 * relief) * (0.6 + slope * 1.4) * base;
    dark += amber * core * 1.6 + cyan * lead * 0.55;

    // topographic contours of the drape, lit near the beam, a faint trace elsewhere
    float zc = vFold * 26.0;
    float cz = abs(fract(zc) - 0.5);
    float contour = 1.0 - smoothstep(0.0, fwidth(zc) * 1.3, 0.5 - cz);
    float major = step(0.5, fract(zc * 0.2 + 0.1)) ;
    float lit = exp(-abs(dBeam) * 1.6);
    dark += mix(cyan, amber, lit) * contour * (0.05 + 0.5 * lit) * mix(0.55, 1.0, major);

    // calibration crosshairs on a 0.5-unit CAD grid, plus a fine reticle ring
    vec2 gc = vLocal / 0.5;
    vec2 cell = (fract(gc) - 0.5) * 0.5;
    vec2 fw = fwidth(vLocal);
    float arm = 0.05;
    float plusH = (1.0 - smoothstep(0.0, fw.y * 1.2, abs(cell.y))) * step(abs(cell.x), arm);
    float plusV = (1.0 - smoothstep(0.0, fw.x * 1.2, abs(cell.x))) * step(abs(cell.y), arm);
    float plus = max(plusH, plusV);
    float ring = 1.0 - smoothstep(0.0, max(fw.x, fw.y) * 1.2, abs(length(cell) - 0.075));
    ring *= step(0.5, fract(atan(cell.y, cell.x) * 1.273 + 0.125)); // broken reticle
    float marks = max(plus, ring * lit);
    dark += mix(vec3(0.75, 0.8, 0.85), cyan, lit) * marks * (0.12 + 0.75 * lit);

    col = mix(col, dark, uScan);
  }

  // soft dissolve at the sheet edges + distance
  // lockstitch line on the fabric that has passed under the needle
  if (uStrip > 0.01) {
    float sewn = smoothstep(-0.01, 0.03, vStrip.x);
    float fwY = fwidth(vStrip.y);
    float seam = 1.0 - smoothstep(0.0035, 0.0035 + fwY * 1.5, abs(vStrip.y));
    float dash = step(0.36, fract((vStrip.x - uFeed) * 32.0));
    col = mix(col, vec3(0.11, 0.12, 0.14), seam * dash * sewn * uStrip * 0.92);
  }

  float edgeY = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
  float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
             * mix(edgeY, smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y), uStrip);
  float fog = 1.0 - smoothstep(10.0, 15.0, -vViewPos.z);

  gl_FragColor = vec4(col, edge * fog * uOpacity);
  #include <colorspace_fragment>
}
`;
