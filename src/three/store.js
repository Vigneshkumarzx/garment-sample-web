// Shared, mutable view state. GSAP ScrollTrigger tweens these values;
// the render loop eases the camera and uniforms toward them (damped inertia).
//   yarn  — opacity of the helical yarn feed (stage 1)
//   scan   — 0..1 dark-room laser QC pass, set with the page's light/dark mix
//   models — sewing machine / garment presence, strip — sheet narrowed into the feed strip

export const PRESETS = {
  hero: { px: -0.55, py: 0.55, pz: 6.4, tx: -0.75, ty: -0.25, tz: 0, amp: 1.0, detail: 0.3, opacity: 1, yarn: 1, models: 0, strip: 0 },
  micro: { px: 1.0, py: 0.62, pz: 0.36, tx: 1.0, ty: 0.24, tz: -0.18, amp: 0.26, detail: 1.0, opacity: 1, yarn: 0, models: 0, strip: 0 },
  microEnd: { px: 1.04, py: 0.48, pz: 0.16, tx: 1.04, ty: 0.24, tz: -0.18, amp: 0.2, detail: 1.0, opacity: 1, yarn: 0, models: 0, strip: 0 },
  dye: { px: -2.0, py: 0.5, pz: 5.2, tx: -2.0, ty: -0.2, tz: 0, amp: 0.95, detail: 0.35, opacity: 1, yarn: 0, models: 0, strip: 0 },
  floor: { px: 1.75, py: 0.3, pz: 6.2, tx: 1.75, ty: -0.05, tz: 0, amp: 0.5, detail: 0.5, opacity: 1, yarn: 0, models: 1, strip: 1 },
  floorMobile: { px: 0, py: 0.9, pz: 7.4, tx: 0, ty: 0.55, tz: 0, amp: 0.5, detail: 0.45, opacity: 1, yarn: 0, models: 1, strip: 1 },
  shop: { px: 0.0, py: 2.8, pz: 7.4, tx: 0, ty: -0.2, tz: 0, amp: 0.85, detail: 0.15, opacity: 0.3, yarn: 0, models: 0, strip: 0 },
};

// reveal: 0..1 sewing → finished garment, driven by the factory pillars
export const view = { ...PRESETS.hero, scan: 0, reveal: 0 };
