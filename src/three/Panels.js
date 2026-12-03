import * as THREE from 'three';
import {
  panelVertexShader,
  fragmentShader,
  wallVertexShader,
  wallFragmentShader,
} from './shaders.js';

// Stage 3 (Concept A): an architectural exploded garment pattern.
// Five pattern pieces cut from the dyed knit sheet float in the left column, then
// travel from an exploded assembly view into alignment as the factory pillars scroll.
// Laser guides trace each cut; dashed stitch paths show where seams join the pieces.

const LASER = 0xff5a24;
const THICK = 0.028; // fabric thickness, exaggerated for a sculptural read

const v2 = (x, y) => new THREE.Vector2(x, y);
const L = (a, b) => new THREE.LineCurve(a, b);
const Q = (a, c, b) => new THREE.QuadraticBezierCurve(a, c, b);
const C3 = (a, c1, c2, b) => new THREE.CubicBezierCurve(a, c1, c2, b);
const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/* ───────────── pattern blocks (metres-ish, garment scale ≈ 1.45 tall) ───────────── */
function torsoBlock(neckCtrlY) {
  const hemL = v2(-0.5, -0.72), hemR = v2(0.5, -0.72);
  const ulR = v2(0.5, 0.22), shR = v2(0.4, 0.62), nkR = v2(0.17, 0.72);
  const nkL = v2(-0.17, 0.72), shL = v2(-0.4, 0.62), ulL = v2(-0.5, 0.22);
  return [
    ['hem', L(hemL, hemR)],
    ['sideR', L(hemR, ulR)],
    ['armR', Q(ulR, v2(0.38, 0.3), shR)],
    ['shoulderR', L(shR, nkR)],
    ['neck', C3(nkR, v2(0.12, neckCtrlY), v2(-0.12, neckCtrlY), nkL)],
    ['shoulderL', L(nkL, shL)],
    ['armL', Q(shL, v2(-0.38, 0.3), ulL)],
    ['sideL', L(ulL, hemL)],
  ];
}
function sleeveBlock() {
  const a = v2(-0.44, -0.02), b = v2(0.44, -0.02), h1 = v2(0.34, -0.4), h0 = v2(-0.34, -0.4);
  return [
    ['cap', C3(a, v2(-0.26, 0.42), v2(0.26, 0.42), b)],
    ['seamR', L(b, h1)],
    ['hem', L(h1, h0)],
    ['seamL', L(h0, a)],
  ];
}

/* ───────────── geometry helpers ───────────── */
// gentle cylindrical curvature: z = -k x², with matching normals
function bend(geo, k) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, pos.getZ(i) - k * x * x);
    if (nor) {
      n.fromBufferAttribute(nor, i);
      n.x += 2 * k * x * n.z;
      n.normalize();
      nor.setXYZ(i, n.x, n.y, n.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}
const bendPoint = (p, k, z = 0) => new THREE.Vector3(p.x, p.y, z - k * p.x * p.x);

function outwardNormals(pts, sign) {
  // pts: closed loop (last == first); sign = 1 for CCW, -1 for CW
  const n = pts.length - 1;
  return pts.map((_, i) => {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    return v2(b.y - a.y, -(b.x - a.x)).multiplyScalar(sign).normalize();
  });
}

function maskTexture(pts, box) {
  const w = box.max.x - box.min.x, h = box.max.y - box.min.y;
  const W = 512, H = Math.round((512 * h) / w);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  pts.forEach((p, i) => {
    const x = ((p.x - box.min.x) / w) * W, y = ((box.max.y - p.y) / h) * H;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function wallGeometry(pts, normals, k) {
  const N = pts.length;
  const position = [], normal = [], uv = [], index = [];
  pts.forEach((p, i) => {
    const nn = normals[i];
    position.push(p.x, p.y, 0, p.x, p.y, -THICK);
    normal.push(nn.x, nn.y, 0, nn.x, nn.y, 0);
    uv.push(i / (N - 1), 1, i / (N - 1), 0);
    if (i < N - 1) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return bend(g, k);
}

function lineDistances(geo, segments) {
  // persistent lineDistance attribute; base distances kept so dashes can march
  const pos = geo.attributes.position;
  const base = new Float32Array(pos.count);
  for (let i = 1; i < pos.count; i++) {
    if (segments && i % 2 === 0) continue;
    const dx = pos.getX(i) - pos.getX(i - 1), dy = pos.getY(i) - pos.getY(i - 1), dz = pos.getZ(i) - pos.getZ(i - 1);
    base[i] = (segments ? 0 : base[i - 1]) + Math.hypot(dx, dy, dz);
  }
  let attr = geo.getAttribute('lineDistance');
  if (!attr) {
    attr = new THREE.BufferAttribute(new Float32Array(pos.count), 1);
    geo.setAttribute('lineDistance', attr);
  }
  return { attr, base };
}
function march(d, offset) {
  for (let i = 0; i < d.base.length; i++) d.attr.array[i] = d.base[i] + offset;
  d.attr.needsUpdate = true;
}

/* ───────────── the five pieces ───────────── */
const deg = THREE.MathUtils.degToRad;
const PIECES = [
  {
    id: 'front',
    block: () => torsoBlock(0.44),
    k: 0.3,
    exploded: { p: [-0.6, -0.3, 0.4], r: [0.06, 0.42, 0.03] },
    assembled: { p: [0, 0, 0.07], r: [0, 0, 0] },
    seams: ['shoulderL', 'shoulderR', 'sideL', 'sideR', 'armL', 'armR', 'neck', 'hem'],
  },
  {
    id: 'back',
    block: () => torsoBlock(0.64),
    k: -0.3,
    exploded: { p: [0.62, 0.02, -0.6], r: [0.04, 0.42, -0.03] },
    assembled: { p: [0, 0, -0.07], r: [0, 0, 0] },
    seams: ['shoulderL', 'shoulderR', 'sideL', 'sideR', 'armL', 'armR', 'neck'],
  },
  {
    id: 'sleeveL',
    block: sleeveBlock,
    k: 0.45,
    exploded: { p: [-1.25, 0.82, 0.1], r: [0.1, 0.55, 0.38] },
    // flat-lay: the cap folds in half (front + back armhole) and the sleeve drops
    assembled: { p: [-0.56, 0.4, -0.01], r: [0, 0, deg(-76)], s: [0.55, 1, 1] },
    seams: ['cap', 'hem'],
  },
  {
    id: 'sleeveR',
    block: sleeveBlock,
    k: 0.45,
    exploded: { p: [1.12, 1.0, -0.35], r: [0.1, 0.3, -0.45] },
    assembled: { p: [0.56, 0.4, -0.01], r: [0, 0, deg(76)], s: [0.55, 1, 1] },
    seams: ['cap', 'hem'],
  },
  {
    id: 'collar',
    ring: { r: 0.185, h: 0.075 },
    exploded: { p: [0.02, 1.42, 0.3], r: [1.05, 0.2, 0.18] },
    assembled: { p: [0, 0.66, 0], r: [0.22, 0, 0] },
    seams: ['ring'],
  },
];

// seams that get joined, and how many stitch links bridge each pair
const JOINS = [
  ['front', 'shoulderL', 'back', 'shoulderL', 4],
  ['front', 'shoulderR', 'back', 'shoulderR', 4],
  ['front', 'sideL', 'back', 'sideL', 6],
  ['front', 'sideR', 'back', 'sideR', 6],
  ['front', 'armL', 'sleeveL', 'cap', 5],
  ['back', 'armL', 'sleeveL', 'cap', 5],
  ['front', 'armR', 'sleeveR', 'cap', 5],
  ['back', 'armR', 'sleeveR', 'cap', 5],
  ['front', 'neck', 'collar', 'ring', 6],
  ['back', 'neck', 'collar', 'ring', 5],
];

const pose = ({ p, r, s = [1, 1, 1] }) => ({
  p: new THREE.Vector3(...p),
  s: new THREE.Vector3(...s),
  q: new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
});

export function createPanels({ sheetUniforms, mobile = false }) {
  const root = new THREE.Group();
  root.scale.setScalar(0.85);
  const guideMat = new THREE.LineBasicMaterial({ color: LASER, transparent: true, opacity: 0, depthWrite: false });
  const seamMat = new THREE.LineDashedMaterial({
    color: LASER, dashSize: 0.028, gapSize: 0.018, transparent: true, opacity: 0, depthWrite: false,
  });
  const linkMat = new THREE.LineDashedMaterial({
    color: LASER, dashSize: 0.022, gapSize: 0.026, transparent: true, opacity: 0, depthWrite: false,
  });
  const wallUniforms = { uTime: { value: 0 }, uGlow: { value: 0 } };
  const disposables = [guideMat, seamMat, linkMat];
  const dashed = [];

  const pieces = PIECES.map((def, i) => {
    const group = new THREE.Group();
    const fabricUniforms = {
      ...sheetUniforms, // shared refs: dye colour, finish, threads, detail follow the lab
      uOpacity: { value: 0 },
      uThreads: { value: 46 }, // coarser than the sheet: legible knit, no moiré at this distance
      uMask: { value: null },
      uUseMask: { value: 1 },
      uRib: { value: 0 },
      uWeaveScale: { value: new THREE.Vector2(0, 0) },
    };
    const fabricMat = new THREE.ShaderMaterial({
      vertexShader: panelVertexShader,
      fragmentShader,
      uniforms: fabricUniforms,
      defines: { PANEL: '' },
      side: THREE.DoubleSide,
      transparent: true,
    });
    const wallMat = new THREE.ShaderMaterial({
      vertexShader: wallVertexShader,
      fragmentShader: wallFragmentShader,
      uniforms: { ...wallUniforms, uOpacity: { value: 0 }, uColor: { value: new THREE.Color(0xd9d0c0) } },
      side: THREE.DoubleSide,
      transparent: true,
    });
    disposables.push(fabricMat, wallMat);
    const seams = {};

    if (def.ring) {
      // ribbed crew-neck collar: an open band with real thickness
      const { r, h } = def.ring;
      fabricUniforms.uUseMask.value = 0;
      fabricUniforms.uRib.value = 1;
      fabricUniforms.uWeaveScale.value.set(Math.PI * 2 * r, h);
      const outer = new THREE.CylinderGeometry(r, r * 1.04, h, 128, 1, true);
      const inner = new THREE.CylinderGeometry(r - THICK, r * 1.04 - THICK, h, 128, 1, true);
      const lip = new THREE.RingGeometry(r - THICK, r, 128, 1);
      lip.rotateX(-Math.PI / 2);
      lip.translate(0, h / 2, 0);
      group.add(new THREE.Mesh(outer, fabricMat), new THREE.Mesh(inner, fabricMat), new THREE.Mesh(lip, wallMat));
      disposables.push(outer, inner, lip);
      const circle = (rad, y) =>
        Array.from({ length: 97 }, (_, j) => {
          const a = (j / 96) * Math.PI * 2;
          return new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad);
        });
      for (const y of [h / 2 + 0.004, -h / 2 - 0.004]) {
        const g = new THREE.BufferGeometry().setFromPoints(circle(r * (y > 0 ? 1.0 : 1.04) + 0.02, y));
        group.add(new THREE.Line(g, guideMat));
        disposables.push(g);
      }
      const seamPts = circle(r * 1.04 + 0.003, -h / 2 + 0.014);
      const sg = new THREE.BufferGeometry().setFromPoints(seamPts);
      group.add(new THREE.Line(sg, seamMat));
      dashed.push(lineDistances(sg));
      disposables.push(sg);
      seams.ring = circle(r * 1.04, -h / 2);
    } else {
      const segs = def.block();
      const shape = new THREE.Shape();
      segs.forEach(([, c]) => shape.curves.push(c));
      const pts = shape.getSpacedPoints(280);
      const box = new THREE.Box2().setFromPoints(pts).expandByScalar(0.02);
      const size = box.getSize(new THREE.Vector2());
      const center = box.getCenter(new THREE.Vector2());

      const tex = maskTexture(pts, box);
      fabricUniforms.uMask.value = tex;
      const res = mobile ? 48 : 72;
      const cap = new THREE.PlaneGeometry(size.x, size.y, res, Math.round((res * size.y) / size.x));
      cap.translate(center.x, center.y, 0);
      bend(cap, def.k);
      const back = cap.clone();
      back.translate(0, 0, -THICK);
      const sign = THREE.ShapeUtils.isClockWise(pts) ? -1 : 1;
      const normals = outwardNormals(pts, sign);
      const wall = wallGeometry(pts, normals, def.k);
      group.add(new THREE.Mesh(cap, fabricMat), new THREE.Mesh(back, fabricMat), new THREE.Mesh(wall, wallMat));
      disposables.push(tex, cap, back, wall);

      // laser guide: the cutting path, offset just outside the cut
      const guide = pts.map((p, j) => bendPoint(p.clone().addScaledVector(normals[j], 0.035), def.k, 0.004));
      const gg = new THREE.BufferGeometry().setFromPoints(guide);
      group.add(new THREE.Line(gg, guideMat));
      disposables.push(gg);

      // stitch paths, inset by the seam allowance
      for (const [name, curve] of segs) {
        const raw = curve.getSpacedPoints(40);
        seams[name] = raw.map((p) => bendPoint(p, def.k));
        if (!def.seams.includes(name)) continue;
        const inset = raw.map((p, j) => {
          const a = raw[Math.max(j - 1, 0)], b = raw[Math.min(j + 1, raw.length - 1)];
          const inward = v2(-(b.y - a.y), b.x - a.x).multiplyScalar(sign).normalize();
          return bendPoint(p.clone().addScaledVector(inward, 0.03), def.k, 0.006);
        });
        const sg = new THREE.BufferGeometry().setFromPoints(inset);
        group.add(new THREE.Line(sg, seamMat));
        dashed.push(lineDistances(sg));
        disposables.push(sg);
      }
    }

    group.traverse((o) => {
      o.frustumCulled = false;
      o.renderOrder = 2;
    });
    root.add(group);
    return {
      id: def.id,
      group,
      seams,
      exploded: pose(def.exploded),
      assembled: pose(def.assembled),
      fabricUniforms,
      wallMat,
      delay: i * 0.08,
    };
  });
  const byId = Object.fromEntries(pieces.map((p) => [p.id, p]));

  // pair stitch links once, in the assembled pose, so links never cross
  const place = (pc, which) => {
    pc.group.position.copy(pc[which].p);
    pc.group.quaternion.copy(pc[which].q);
    pc.group.scale.copy(pc[which].s);
    pc.group.updateMatrix();
  };
  pieces.forEach((pc) => place(pc, 'assembled'));
  const links = [];
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  for (const [a, sa, b, sb, count] of JOINS) {
    const A = byId[a], B = byId[b];
    const ptsA = A.seams[sa], ptsB = B.seams[sb];
    for (let c = 0; c < count; c++) {
      const ia = Math.round(((c + 0.5) / count) * (ptsA.length - 1));
      tmpA.copy(ptsA[ia]).applyMatrix4(A.group.matrix);
      let best = 0, bestD = Infinity;
      ptsB.forEach((p, j) => {
        const d = tmpB.copy(p).applyMatrix4(B.group.matrix).distanceToSquared(tmpA);
        if (d < bestD) (bestD = d), (best = j);
      });
      links.push({ A, pa: ptsA[ia], B, pb: ptsB[best] });
    }
  }
  const linkGeo = new THREE.BufferGeometry();
  linkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(links.length * 6), 3));
  const linkLines = new THREE.LineSegments(linkGeo, linkMat);
  linkLines.frustumCulled = false;
  linkLines.renderOrder = 3;
  root.add(linkLines);
  disposables.push(linkGeo);
  const linkDash = lineDistances(linkGeo, true);

  const sheetQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, 0.12));
  const origin = new THREE.Vector3(0, 0, 0);
  const P = new THREE.Vector3(), S = new THREE.Vector3(), Qt = new THREE.Quaternion();

  return {
    root,
    /**
     * @param t        time (s)
     * @param enter    0..1 sheet → pieces transition
     * @param build    0..1 progress through the four factory pillars
     * @param opacity  global scene opacity
     * @param pointer  damped pointer (NDC) for parallax
     */
    update(t, enter, build, opacity, pointer) {
      root.visible = enter > 0.002 && opacity > 0.002;
      if (!root.visible) return;

      // 01 knit → 02 dye: pieces float exploded · 03 cut & sew: laser + stitches · 04 QC: aligned
      const assemble = smooth(0.08, 0.95, build);
      const laser = 0.18 + 0.82 * smooth(0.3, 0.52, build) * (1 - smooth(0.8, 0.98, build));
      const stitch = smooth(0.4, 0.68, build);

      root.rotation.y = Math.sin(t * 0.14) * 0.1 + pointer.x * 0.22 - 0.18 * (1 - assemble);
      root.rotation.x = 0.06 - pointer.y * 0.08;
      root.position.y = Math.sin(t * 0.33) * 0.035;

      for (const pc of pieces) {
        const e = smooth(pc.delay, pc.delay + 0.68, enter);
        P.lerpVectors(pc.exploded.p, pc.assembled.p, assemble);
        Qt.slerpQuaternions(pc.exploded.q, pc.assembled.q, assemble);
        // zero-gravity drift, quieter as the pieces lock into place
        const drift = (1 - assemble) * 0.04;
        P.y += Math.sin(t * 0.4 + pc.delay * 20) * drift;
        pc.group.position.lerpVectors(origin, P, e);
        pc.group.quaternion.slerpQuaternions(sheetQ, Qt, e);
        S.lerpVectors(pc.exploded.s, pc.assembled.s, assemble).multiplyScalar(0.55 + 0.45 * e);
        pc.group.scale.copy(S);
        pc.group.updateMatrix();
        pc.fabricUniforms.uOpacity.value = e * opacity;
        pc.wallMat.uniforms.uOpacity.value = e * opacity;
      }

      wallUniforms.uTime.value = t;
      wallUniforms.uGlow.value = laser;
      const vis = smooth(0.6, 1, enter) * opacity;
      guideMat.opacity = laser * 0.75 * (1 - assemble * 0.6) * vis;
      seamMat.opacity = (0.25 + 0.75 * stitch) * vis;
      linkMat.opacity = stitch * 0.9 * vis * (1 - smooth(0.9, 1, assemble) * 0.4);

      // stitch links follow the moving pieces
      const arr = linkGeo.attributes.position.array;
      links.forEach((l, i) => {
        tmpA.copy(l.pa).applyMatrix4(l.A.group.matrix);
        tmpB.copy(l.pb).applyMatrix4(l.B.group.matrix);
        arr.set([tmpA.x, tmpA.y, tmpA.z, tmpB.x, tmpB.y, tmpB.z], i * 6);
      });
      linkGeo.attributes.position.needsUpdate = true;
      const fresh = lineDistances(linkGeo, true);
      linkDash.base = fresh.base;
      march(linkDash, -t * 0.12);
      dashed.forEach((d) => march(d, -t * 0.08));
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
