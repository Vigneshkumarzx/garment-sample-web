// Shared, mutable view state. GSAP ScrollTrigger tweens these values;
// the render loop eases the camera and uniforms toward them (damped inertia).
//   yarn  — opacity of the helical yarn feed (stage 1)
//   panels — 0 = floating knit sheet, 1 = sheet cut into five pattern pieces (stage 3)

export const PRESETS = {
  hero: { px: -0.55, py: 0.55, pz: 6.4, tx: -0.75, ty: -0.25, tz: 0, amp: 1.0, detail: 0.3, opacity: 1, yarn: 1, panels: 0 },
  micro: { px: 1.0, py: 0.62, pz: 0.36, tx: 1.0, ty: 0.24, tz: -0.18, amp: 0.26, detail: 1.0, opacity: 1, yarn: 0, panels: 0 },
  microEnd: { px: 1.04, py: 0.48, pz: 0.16, tx: 1.04, ty: 0.24, tz: -0.18, amp: 0.2, detail: 1.0, opacity: 1, yarn: 0, panels: 0 },
  dye: { px: -2.0, py: 0.5, pz: 5.2, tx: -2.0, ty: -0.2, tz: 0, amp: 0.95, detail: 0.35, opacity: 1, yarn: 0, panels: 0 },
  floor: { px: 1.86, py: 0.3, pz: 7.4, tx: 1.86, ty: 0.05, tz: 0, amp: 0.45, detail: 0.4, opacity: 1, yarn: 0, panels: 1 },
  floorMobile: { px: 0, py: -1.5, pz: 9.2, tx: 0, ty: -1.75, tz: 0, amp: 0.45, detail: 0.4, opacity: 1, yarn: 0, panels: 1 },
  shop: { px: 0.0, py: 1.6, pz: 8.6, tx: 0, ty: 0, tz: 0, amp: 0.45, detail: 0.15, opacity: 0.16, yarn: 0, panels: 1 },
};

// build: 0..1 progress through the four factory pillars (exploded → assembled)
export const view = { ...PRESETS.hero, build: 0 };
