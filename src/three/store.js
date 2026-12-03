// Shared, mutable view state. GSAP ScrollTrigger tweens these values;
// the render loop eases the camera and uniforms toward them (damped inertia).
//   yarn  — opacity of the helical yarn feed (stage 1)
//   morph — 0 = floating knit sheet, 1 = sculpted T-shirt torso (stage 3)

export const PRESETS = {
  hero: { px: -0.55, py: 0.55, pz: 6.4, tx: -0.75, ty: -0.25, tz: 0, amp: 1.0, detail: 0.3, opacity: 1, yarn: 1, morph: 0 },
  micro: { px: 1.0, py: 0.62, pz: 0.36, tx: 1.0, ty: 0.24, tz: -0.18, amp: 0.26, detail: 1.0, opacity: 1, yarn: 0, morph: 0 },
  microEnd: { px: 1.04, py: 0.48, pz: 0.16, tx: 1.04, ty: 0.24, tz: -0.18, amp: 0.2, detail: 1.0, opacity: 1, yarn: 0, morph: 0 },
  dye: { px: -2.0, py: 0.5, pz: 5.2, tx: -2.0, ty: -0.2, tz: 0, amp: 0.95, detail: 0.35, opacity: 1, yarn: 0, morph: 0 },
  floor: { px: 1.3, py: 0.25, pz: 7.0, tx: 1.3, ty: 0.0, tz: 0, amp: 0.45, detail: 0.4, opacity: 1, yarn: 0, morph: 1 },
  floorMobile: { px: 0, py: -0.8, pz: 7.8, tx: 0, ty: -1.0, tz: 0, amp: 0.45, detail: 0.4, opacity: 1, yarn: 0, morph: 1 },
  shop: { px: 0.0, py: 1.6, pz: 8.6, tx: 0, ty: 0, tz: 0, amp: 0.45, detail: 0.15, opacity: 0.16, yarn: 0, morph: 1 },
};

// seam: laser-stitch draw-on progress, driven by its own ScrollTrigger
export const view = { ...PRESETS.hero, seam: 0 };
