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
uniform float uMorph;

varying vec2  vUv;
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

// ── Stage 3: the same sheet wrapped into a sculpted T-shirt body ──────────
// The plane's u runs around the body (seam at centre back), v from hem to neck.
// Front and back panels pinch together beyond the collar to form shoulder seams,
// the side band of the upper body flares out and down into short sleeves.
const vec2 SIZE = vec2(6.0, 4.2);

vec3 teeSurface(vec2 p, float h){
  vec2 uv = p / SIZE + 0.5;
  float a = (uv.x - 0.5) * 6.2831853;   // 0 = centre front
  float v = uv.y;
  float sa = sin(a), ca = cos(a);
  float side = abs(sa);
  float front = max(ca, 0.0);
  float sx = sign(sa) * pow(side, 0.62);
  float sz = sign(ca) * pow(abs(ca), 0.85);

  // body block: slight hem flare, fuller chest
  float W = 0.76 + 0.06 * smoothstep(0.2, 0.6, v) + 0.03 * (1.0 - smoothstep(0.0, 0.12, v));
  float D = 0.27 + 0.07 * front * exp(-pow((v - 0.64) / 0.16, 2.0)) + 0.02 * (1.0 - v);

  float top = smoothstep(0.84, 1.0, v);
  float pinch = top * smoothstep(0.17, 0.3, side);
  vec3 P = vec3(W * sx, mix(-1.2, 1.1, v), D * sz * (1.0 - pinch * 0.96));

  // shoulder slope
  P.y -= 0.2 * smoothstep(0.3, 1.0, side) * smoothstep(0.55, 1.0, v);
  // crew-neck collar curve: front scoops deeper than the back
  float cn = clamp(side / 0.26, 0.0, 1.0);
  float collar = top * (1.0 - cn * cn);                // U-shaped scoop
  P.y -= collar * mix(0.05, 0.19, front);
  P.xz *= 1.0 + collar * 0.04;

  // short set-in sleeves, dropping ~30 deg from the shoulder
  float sleeve = smoothstep(0.6, 0.76, v) * smoothstep(0.4, 0.95, side);
  P.x += sign(sa) * sleeve * 0.52;
  P.y -= sleeve * 0.38;
  P.z *= 1.0 + sleeve * 0.15;

  // procedural folds: knit field as soft relief + hanging drape toward the hem
  vec3 nrm = normalize(vec3(sa / W, 0.0, ca / D));
  float drape = sin(a * 7.0 + v * 2.0) * 0.022 * (1.0 - smoothstep(0.0, 0.55, v));
  drape += sin(a * 3.0 - v * 5.0) * 0.012 * front * smoothstep(0.35, 0.7, v); // chest drape
  P += nrm * (h * 0.22 + drape);
  return P;
}

vec3 surface(vec2 p, float h){
  // the sheet gathers in as it wraps, so the wrap reads as one gesture
  vec3 flatP = vec3(p, h) * (1.0 - 0.45 * uMorph);
  if (uMorph <= 0.0001) return flatP;
  return mix(flatP, teeSurface(p, h), uMorph);
}

void main(){
  vec2 p = position.xy;
  float e = 0.02;
  float h  = field(p);
  float hx = field(p + vec2(e, 0.0));
  float hy = field(p + vec2(0.0, e));

  vec3 P  = surface(p, h);
  vec3 tu = surface(p + vec2(e, 0.0), hx) - P;
  vec3 tv = surface(p + vec2(0.0, e), hy) - P;
  vec3 n  = normalize(cross(tu, tv));

  vec4 mv = modelViewMatrix * vec4(P, 1.0);

  vViewPos = mv.xyz;
  vNormalV = normalize(normalMatrix * n);
  vTanU    = normalize(normalMatrix * normalize(tu));
  vTanV    = normalize(normalMatrix * normalize(tv));
  vUv    = uv;
  vLocal = p;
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
uniform float uMorph;    // 0 = flat sheet, 1 = sculpted garment
uniform float uSeam;     // laser-stitch draw-on progress

varying vec2  vUv;
varying vec2  vLocal;
varying vec3  vViewPos;
varying vec3  vNormalV;
varying vec3  vTanU;
varying vec3  vTanV;
varying float vFold;

// anti-aliased line: x = core, y = soft halo
vec2 seamLine(float d, float w){
  float fw = fwidth(d);
  float ad = abs(d);
  return vec2(1.0 - smoothstep(w, w + fw * 1.5, ad), exp(-ad * ad / (w * w * 40.0 + fw * fw * 4.0)));
}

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

  // ---------- garment: studio rim light, shaded interior, laser-stitched seams ----------
  if (uMorph > 0.001) {
    float rimF = pow(1.0 - NoV, 2.6);
    float rimKey = rimF * (0.45 + 0.55 * max(dot(Nb, normalize(vec3(0.85, 0.25, 0.0))), 0.0));
    float rimFill = rimF * max(dot(Nb, normalize(vec3(-0.9, 0.1, 0.0))), 0.0);
    vec3 studio = col * mix(0.82, 1.06, smoothstep(0.0, 1.0, vUv.y)); // top-lit, hem falls into shade
    studio *= mix(0.78, 1.0, smoothstep(-0.2, 0.75, dot(Nb, L1)));      // deeper key/shadow ratio
    studio += vec3(1.0, 0.96, 0.9) * rimKey * 0.6 + vec3(0.85, 0.9, 1.0) * rimFill * 0.16;
    if (!gl_FrontFacing) studio *= 0.62;                              // inside the body
    col = mix(col, studio, uMorph);

    float u = vUv.x, v = vUv.y;
    float side = abs(sin((u - 0.5) * 6.2831853));
    float sleeveZone = smoothstep(0.6, 0.66, v);
    float du = min(abs(u - 0.25), abs(u - 0.75));
    float arm = min(min(abs(u - 0.1024), abs(u - 0.3976)), min(abs(u - 0.6024), abs(u - 0.8976)));
    vec2 sm = seamLine(du, 0.0014);                                  // side seams + sleeve fold line
    sm = max(sm, seamLine(arm, 0.0014) * sleeveZone);               // set-in armholes
    sm = max(sm, seamLine(du - 0.02, 0.0011) * sleeveZone);         // twin-needle sleeve hem
    sm = max(sm, seamLine(v - 0.988, 0.002) * smoothstep(0.2, 0.28, side)); // taped shoulder seam
    float neck = 1.0 - smoothstep(0.17, 0.24, side);
    sm = max(sm, max(seamLine(v - 0.955, 0.0016), seamLine(v - 0.972, 0.0016)) * neck); // collar rib
    sm = max(sm, max(seamLine(v - 0.03, 0.0016), seamLine(v - 0.045, 0.0016)));        // twin-needle hem

    float dash = step(0.32, fract((u * 1.4 + v) * 240.0));
    float k = 1.0 - v;                                               // laser sweeps neck to hem
    float head = uSeam * 1.12;
    float reveal = 1.0 - smoothstep(head - 0.06, head, k);
    float hot = exp(-pow((k - head) / 0.025, 2.0)) * step(0.001, uSeam) * (1.0 - step(1.0, uSeam));
    float shimmer = 0.75 + 0.25 * sin(k * 60.0 - uTime * 3.0);
    vec3 laser = vec3(1.0, 0.36, 0.14);
    float facing = gl_FrontFacing ? 1.0 : 0.0;
    float on = uMorph * reveal * facing;
    col = mix(col, laser * (0.9 + hot * 0.8), sm.x * dash * on * 0.92);
    col += laser * sm.y * on * (0.12 * shimmer + hot * 0.5);
  }

  // soft dissolve at the sheet edges + distance (the garment keeps its edges)
  float edge = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x)
             * smoothstep(0.0, 0.2, vUv.y)  * smoothstep(1.0, 0.8, vUv.y);
  edge = mix(edge, 1.0, smoothstep(0.0, 0.6, uMorph));
  float fog = 1.0 - smoothstep(10.0, 15.0, -vViewPos.z);

  gl_FragColor = vec4(col, edge * fog * uOpacity);
  #include <colorspace_fragment>
}
`;
