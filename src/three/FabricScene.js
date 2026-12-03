import * as THREE from 'three';
import { vertexShader, fragmentShader } from './shaders.js';
import { view } from './store.js';
import { createYarn } from './Yarn.js';
import { SWATCHES } from '../content.js';

const RIPPLE_SPEED = 1.5;
const RIPPLE_DONE = 6.5; // seconds until the colour front has crossed the whole sheet

const lerp = (a, b, k) => a + (b - a) * k;
const damp = (current, target, lambda, dt) => current + (target - current) * (1 - Math.exp(-lambda * dt));

export class FabricScene {
  constructor(canvas, { reducedMotion = false } = {}) {
    this.canvas = canvas;
    this.reduced = reducedMotion;
    this.disposed = false;

    const renderer = (this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    }));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.01, 60);
    this.camera.position.set(view.px, view.py, view.pz);
    this.lookAt = new THREE.Vector3(view.tx, view.ty, view.tz);

    const mobile = window.innerWidth < 768;
    const geometry = new THREE.PlaneGeometry(6, 4.2, mobile ? 220 : 360, mobile ? 154 : 252);

    const ivory = new THREE.Color(SWATCHES[0].hex);
    this.uniforms = {
      uTime: { value: 0 },
      uAmp: { value: view.amp },
      uMouse: { value: new THREE.Vector2(50, 50) },
      uMouseStrength: { value: 0 },
      uMouseDir: { value: new THREE.Vector2() },
      uRippleOrigin: { value: new THREE.Vector2() },
      uRippleTime: { value: 100 },
      uRippleSpeed: { value: RIPPLE_SPEED },
      uColorA: { value: ivory.clone() },
      uColorB: { value: ivory.clone() },
      uThreads: { value: 90 },
      uDetail: { value: view.detail },
      uOpacity: { value: 0 },
      uSheenAmt: { value: 1 },
      uFuzzAmt: { value: 1 },
      uMottle: { value: 0 },
      uMorph: { value: view.morph },
      uSeam: { value: 0 },
    };
    this.finish = { sheen: 1, fuzz: 1, mottle: 0 };

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      transparent: true,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.rotation.set(-0.55, 0, 0.12);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    // stage 1: helical yarn feed, parented so it always stands on the sheet's normal
    this.yarn = createYarn({ mobile });
    this.yarnOpacity = view.yarn;
    this.mesh.add(this.yarn.mesh);

    // pointer state (NDC) and damped local-space cursor on the cloth
    this.pointer = new THREE.Vector2(0, 0);
    this.pointerPrev = new THREE.Vector2(0, 0);
    this.pointerSmooth = new THREE.Vector2(0, 0);
    this.pointerActive = false;
    this.mouseTarget = new THREE.Vector2(50, 50);
    this.mouseDirTarget = new THREE.Vector2();
    this.strengthTarget = 0;

    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane();
    this.tmpV3 = new THREE.Vector3();
    this.tmpN = new THREE.Vector3();
    this.tmpV2 = new THREE.Vector2();

    this.onResize = this.onResize.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerLeave = () => (this.pointerActive = false);
    this.tick = this.tick.bind(this);

    window.addEventListener('resize', this.onResize);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', this.onPointerLeave);

    this.onResize();
    this.clock = new THREE.Clock();
    this.time = 0;
    this.raf = requestAnimationFrame(this.tick);
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // keep the composition on portrait screens
    this.camera.fov = w / h < 0.8 ? 50 : 35;
    this.camera.updateProjectionMatrix();
  }

  onPointerMove(e) {
    this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    this.pointerActive = true;
  }

  /** Project an NDC coordinate onto the (undisplaced) cloth plane, in local XY. */
  localAt(ndcX, ndcY, out) {
    this.tmpV2.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.tmpV2, this.camera);
    this.tmpN.set(0, 0, 1).applyQuaternion(this.mesh.quaternion);
    this.plane.setFromNormalAndCoplanarPoint(this.tmpN, this.mesh.position);
    const hit = this.raycaster.ray.intersectPlane(this.plane, this.tmpV3);
    if (!hit) return false;
    this.mesh.worldToLocal(hit);
    out.set(hit.x, hit.y);
    return true;
  }

  /** Morph to a new dye colour with a fluid ripple crossing the sheet. */
  setColor(hex) {
    const u = this.uniforms;
    if (u.uRippleTime.value < RIPPLE_DONE) u.uColorA.value.copy(u.uColorB.value);
    u.uColorB.value.set(hex);
    const ndcX = window.innerWidth < 768 ? 0 : 0.3;
    if (!this.localAt(ndcX, 0, u.uRippleOrigin.value)) u.uRippleOrigin.value.set(0, 0);
    u.uRippleTime.value = 0;
  }

  /** Fabric finish presets, eased in the render loop. */
  setFinish({ sheen = 1, fuzz = 1, mottle = 0 }) {
    this.finish = { sheen, fuzz, mottle };
  }

  tick() {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);

    const dt = Math.min(this.clock.getDelta(), 1 / 20);
    this.time += dt * (this.reduced ? 0.35 : 1);
    const t = this.time;
    const u = this.uniforms;

    // sheet → garment morph (eased again here so scroll jumps never snap)
    u.uMorph.value = damp(u.uMorph.value, view.morph, 2.2, dt);
    u.uSeam.value = damp(u.uSeam.value, view.seam, 3.0, dt);
    const m = u.uMorph.value;
    const mk = m * m * (3 - 2 * m);

    this.pointerSmooth.x = damp(this.pointerSmooth.x, this.pointer.x, 2.2, dt);
    this.pointerSmooth.y = damp(this.pointerSmooth.y, this.pointer.y, 2.2, dt);

    // zero-gravity drift for the sheet; the garment stands upright, turning slowly
    // like a suspended museum piece, with cursor parallax
    const cursor = this.reduced ? 0 : 1;
    const teeY = Math.sin(t * 0.16) * 0.42 + this.pointerSmooth.x * 0.35 * cursor;
    const teeX = 0.05 - this.pointerSmooth.y * 0.12 * cursor;
    this.mesh.rotation.set(
      lerp(-0.55 + Math.sin(t * 0.13) * 0.03, teeX, mk),
      lerp(0, teeY, mk),
      lerp(0.12 + Math.sin(t * 0.08) * 0.035, Math.sin(t * 0.11) * 0.02, mk)
    );
    this.mesh.position.y = Math.sin(t * 0.33) * lerp(0.03, 0.045, mk) * Math.min(view.pz / 3, 1);
    this.mesh.updateMatrixWorld();

    this.yarnOpacity = damp(this.yarnOpacity, view.yarn, 2.4, dt);
    this.yarn.update(t, this.yarnOpacity * u.uOpacity.value);

    // camera eases toward scroll-driven targets, plus subtle cursor parallax
    const par = this.reduced ? 0 : 0.06 * Math.min(view.pz / 3, 1);
    const cam = this.camera.position;
    cam.x = damp(cam.x, view.px + this.pointerSmooth.x * par, 3.4, dt);
    cam.y = damp(cam.y, view.py + this.pointerSmooth.y * par * 0.6, 3.4, dt);
    cam.z = damp(cam.z, view.pz, 3.4, dt);
    this.lookAt.x = damp(this.lookAt.x, view.tx, 3.4, dt);
    this.lookAt.y = damp(this.lookAt.y, view.ty, 3.4, dt);
    this.lookAt.z = damp(this.lookAt.z, view.tz, 3.4, dt);
    this.camera.lookAt(this.lookAt);
    this.camera.updateMatrixWorld();

    u.uTime.value = t;
    u.uAmp.value = damp(u.uAmp.value, view.amp, 2.5, dt);
    u.uDetail.value = damp(u.uDetail.value, view.detail, 2.5, dt);
    u.uOpacity.value = damp(u.uOpacity.value, view.opacity, 2.0, dt);
    u.uSheenAmt.value = damp(u.uSheenAmt.value, this.finish.sheen, 2.2, dt);
    u.uFuzzAmt.value = damp(u.uFuzzAmt.value, this.finish.fuzz, 2.2, dt);
    u.uMottle.value = damp(u.uMottle.value, this.finish.mottle, 2.2, dt);

    // dye ripple
    if (u.uRippleTime.value < 100) {
      u.uRippleTime.value += dt;
      if (u.uRippleTime.value >= RIPPLE_DONE) {
        u.uColorA.value.copy(u.uColorB.value);
        u.uRippleTime.value = 100;
      }
    }

    // cursor wind / touch with damped inertia
    const speed = this.pointer.distanceTo(this.pointerPrev) / Math.max(dt, 1e-3);
    if (speed > 0.001) {
      this.mouseDirTarget.set(this.pointer.x - this.pointerPrev.x, this.pointer.y - this.pointerPrev.y).normalize();
    }
    this.pointerPrev.copy(this.pointer);
    // the cursor only presses into the flat sheet, never the sculpted garment
    this.strengthTarget = this.pointerActive && !this.reduced ? Math.min(1, 0.22 + speed * 0.55) * (1 - mk) : 0;
    const rising = this.strengthTarget > u.uMouseStrength.value;
    u.uMouseStrength.value = damp(u.uMouseStrength.value, this.strengthTarget, rising ? 5 : 1.1, dt);

    if (this.localAt(this.pointer.x, this.pointer.y, this.tmpV2)) this.mouseTarget.copy(this.tmpV2);
    u.uMouse.value.x = damp(u.uMouse.value.x, this.mouseTarget.x, 4.5, dt);
    u.uMouse.value.y = damp(u.uMouse.value.y, this.mouseTarget.y, 4.5, dt);
    u.uMouseDir.value.x = damp(u.uMouseDir.value.x, this.mouseDirTarget.x, 3, dt);
    u.uMouseDir.value.y = damp(u.uMouseDir.value.y, this.mouseDirTarget.y, 3, dt);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.documentElement.removeEventListener('pointerleave', this.onPointerLeave);
    this.yarn.dispose();
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
