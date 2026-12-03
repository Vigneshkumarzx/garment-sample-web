import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Stage 1: combed-cotton yarn filaments spiralling down through a circular-knitting
// needle ring and fanning out into the knit sheet. Built as one merged tube mesh and
// parented to the fabric, so the helix axis is always the fabric normal (local +z).

const vertexShader = /* glsl */ `
attribute float aStrand;
varying vec2  vUv;
varying vec3  vN;
varying vec3  vView;
varying float vStrand;
void main(){
  vUv = uv;
  vStrand = aStrand;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = mv.xyz;
  vN = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying vec2  vUv;
varying vec3  vN;
varying vec3  vView;
varying float vStrand;
void main(){
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.45, 0.85, 0.55));
  float d = max(dot(N, L) * 0.6 + 0.4, 0.0);

  // two-ply twist striation
  float ply = 0.86 + 0.14 * sin(vUv.y * 12.566 + vUv.x * 300.0);
  vec3 cotton = vec3(0.84, 0.78, 0.66);
  vec3 sun = vec3(1.0, 0.83, 0.55);
  vec3 col = cotton * (0.4 + 0.72 * d) * ply;
  col += sun * pow(1.0 - abs(dot(N, V)), 2.0) * 0.35;

  float ring = step(vStrand, -0.5);
  // sunlight travelling down each filament as it feeds the needle ring
  float s = fract(vUv.x * mix(3.0, 2.0, ring) - uTime * 0.22 + vStrand);
  float glint = smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.03, 0.16, s));
  col += sun * glint * 0.85;

  // fade in from the creel, weave out into the fabric
  float a = mix(smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x)), 0.85, ring);
  gl_FragColor = vec4(col, a * uOpacity);
  #include <colorspace_fragment>
}
`;

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

export function createYarn({ mobile = false } = {}) {
  const STRANDS = mobile ? 24 : 36;
  const H = 3.6; // creel height above the sheet
  const TURNS = 1.75;
  const RING_S = 0.72; // where the filaments pass the needle cylinder
  const radiusAt = (s) => 1.15 - 0.5 * smooth(0, RING_S, s) + 0.58 * smooth(RING_S, 1, s);
  const heightAt = (s) => H * Math.pow(1 - s, 1.25);

  const parts = [];
  for (let i = 0; i < STRANDS; i++) {
    const phase = (i / STRANDS) * Math.PI * 2;
    const jit = Math.sin(i * 12.9898) * 0.04;
    const pts = [];
    for (let k = 0; k <= 64; k++) {
      const s = k / 64;
      const ang = phase + s * TURNS * Math.PI * 2;
      const r = radiusAt(s) * (1 + jit);
      pts.push(new THREE.Vector3(r * Math.cos(ang), r * Math.sin(ang) * 0.92, heightAt(s)));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), mobile ? 140 : 220, 0.0075, 5, false);
    const seed = (Math.sin(i * 78.233) * 43758.5453) % 1;
    g.setAttribute('aStrand', new THREE.Float32BufferAttribute(new Array(g.attributes.position.count).fill(Math.abs(seed)), 1));
    parts.push(g);
  }

  // the needle cylinder rim
  const ring = new THREE.TorusGeometry(radiusAt(RING_S) * 0.98, 0.006, 6, 200);
  ring.scale(1, 0.92, 1);
  ring.translate(0, 0, heightAt(RING_S));
  ring.setAttribute('aStrand', new THREE.Float32BufferAttribute(new Array(ring.attributes.position.count).fill(-1), 1));
  parts.push(ring);

  const geometry = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());

  const uniforms = { uTime: { value: 0 }, uOpacity: { value: 1 } };
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.position.set(mobile ? 0.5 : 1.5, mobile ? 0.9 : 0.35, 0.02);

  return {
    mesh,
    uniforms,
    update(t, opacity) {
      uniforms.uTime.value = t;
      uniforms.uOpacity.value = opacity;
      mesh.visible = opacity > 0.005;
      mesh.rotation.z = -t * 0.22; // feed spirals down toward the sheet
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
