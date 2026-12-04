import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { view, PRESETS } from './three/store.js';

/**
 * Deterministic camera choreography. Each scroll segment reports its progress;
 * the latest segment that has started owns the view. No tween state to fight over,
 * so scrolling up, down, or refreshing mid-page always lands on the right shot.
 */
function createCameraRig() {
  const segs = [];
  const smooth = gsap.parseEase('power2.inOut');
  const apply = () => {
    let cur = segs[0]?.from ?? view;
    let active = null;
    for (const s of segs) if (s.p > 0) active = s;
    if (active) {
      const k = smooth(active.p);
      cur = {};
      for (const key in active.from) cur[key] = active.from[key] + (active.to[key] - active.from[key]) * k;
    }
    Object.assign(view, cur);
  };
  const add = (from, to, st) => {
    const s = { from, to, p: 0 };
    segs.push(s);
    const sync = (self) => {
      s.p = self.progress;
      apply();
    };
    ScrollTrigger.create({ ...st, onUpdate: sync, onRefresh: sync });
  };
  return { add };
}

export function initChoreography(root, { reduced, onSection }) {
  return gsap.context(() => {
    const ease = 'expo.out';
    const rig = createCameraRig();

    // ── Intro: staggered kinetic typography ─────────────────────────────
    if (!reduced) {
      gsap
        .timeline({ delay: 0.15 })
        .from('.hero__title .split__char', {
          yPercent: 115,
          rotate: 7,
          duration: 1.1,
          ease,
          stagger: 0.014,
        })
        .from(
          ['.hero__eyebrow', '.hero__lede', '.hero__cta > *', '.hero__stats > *'],
          { y: 26, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: 0.07 },
          '-=1.0'
        )
        .from('.nav', { y: -24, autoAlpha: 0, duration: 1, ease: 'power3.out' }, '<')
        .from('.rail', { x: 20, autoAlpha: 0, duration: 1, ease: 'power3.out' }, '<');
    }

    // ── 01 → 02: hero text lifts away while the camera dives into the cloth ─
    gsap.to('.hero__content', {
      yPercent: -22,
      autoAlpha: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 25%', scrub: true },
    });
    gsap.to('.hero__stats', {
      y: -60,
      autoAlpha: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: '30% top', end: 'bottom 40%', scrub: true },
    });
    rig.add(PRESETS.hero, PRESETS.micro, { trigger: '.micro', start: 'top bottom', end: 'top top' });

    // The headline, card 01 and the HUD land during the last stretch of the
    // dive, so the zoom settles onto finished type, never an empty frame.
    gsap
      .timeline({
        scrollTrigger: { trigger: '.micro', start: 'top 45%', end: 'top 2%', scrub: 0.5 },
        defaults: { ease: 'power2.out' },
      })
      .from('.micro__dof', { autoAlpha: 0, duration: 0.45 }, 0.55)
      .from('.micro__intro > *', { y: 36, autoAlpha: 0, stagger: 0.1, duration: 0.6 }, 0.05)
      .from('.tag--1', { y: 36, autoAlpha: 0, duration: 0.6 }, 0.3)
      .from('.tag--1 .tag__pin', { scaleY: 0, duration: 0.4 }, 0.6)
      .from('.micro__hud > *', { y: 24, autoAlpha: 0, stagger: 0.08, duration: 0.5 }, 0.45);

    // ── 02: pinned micro-fibre study with glass callouts ──────────────────
    const mag = root.querySelector('.js-mag');
    const magObj = { v: 1 };
    const micro = gsap.timeline({
      scrollTrigger: {
        trigger: '.micro',
        start: 'top top',
        end: '+=260%',
        pin: true,
        scrub: 0.8,
      },
    });
    rig.add(PRESETS.micro, PRESETS.microEnd, { trigger: '.micro', start: 'top top', end: '+=260%' });
    micro
      .to(
        magObj,
        {
          v: 40,
          duration: 4,
          ease: 'none',
          onUpdate: () => (mag.textContent = Math.round(magObj.v)),
        },
        0
      );

    // Cards 02-04 follow one by one while the section is pinned.
    gsap.utils.toArray('.tag').slice(1).forEach((tag, i) => {
      micro
        .from(tag, { y: 40, autoAlpha: 0, duration: 0.7, ease: 'power3.out' }, 0.35 + i * 0.7)
        .from(tag.querySelector('.tag__pin'), { scaleY: 0, duration: 0.5, ease: 'power2.out' }, 0.6 + i * 0.7);
    });
    micro
      .to('.micro__intro', { autoAlpha: 0, y: -40, duration: 0.6 }, 3.7)
      .to('.tag, .micro__hud', { autoAlpha: 0, y: -50, stagger: 0.04, duration: 0.5 }, 3.9);

    // ── 02 → 03: pull back, fabric slides right for the dye bench ─────────
    rig.add(PRESETS.microEnd, PRESETS.dye, { trigger: '.dye', start: 'top bottom', end: 'top 15%' });
    // ── 03 → 04: lights out — dark-room laser QC inspection ─────────────
    const floorShot = window.innerWidth < 860 ? PRESETS.floorMobile : PRESETS.floor;
    rig.add(PRESETS.dye, floorShot, { trigger: '.floor', start: 'top bottom', end: 'top 15%' });
    // ── 04 → 05: lights back on, sheet recedes behind the lines ───────────
    rig.add(floorShot, PRESETS.shop, { trigger: '.shop', start: 'top 80%', end: 'top 20%' });

    // 04: pillars 01–02 the strip feeds the needle, 03–04 the finished garment rises
    const setReveal = (self) => {
      const k = Math.min(Math.max((self.progress - 0.42) / 0.4, 0), 1);
      view.reveal = k * k * (3 - 2 * k);
    };
    ScrollTrigger.create({ trigger: '.pillars', start: 'top 70%', end: 'bottom 75%', onUpdate: setReveal, onRefresh: setReveal });

    // Light ↔ dark: one value from two scrubbed triggers, so the page, the section
    // tokens, the nav and the shader can never disagree.
    const floorEl = root.querySelector('.floor');
    const darkroom = root.querySelector('.darkroom');
    const mixInk = gsap.utils.interpolate('#111827', '#F8F9FA');
    const mixInk2 = gsap.utils.interpolate('rgba(75, 85, 99, 1)', 'rgba(248, 249, 250, 0.72)');
    const mixInk3 = gsap.utils.interpolate('rgba(139, 147, 161, 1)', 'rgba(248, 249, 250, 0.55)');
    const mixLine = gsap.utils.interpolate('rgba(17, 24, 39, 0.12)', 'rgba(248, 249, 250, 0.16)');
    const dim = { in: 0, out: 0 };
    let darkClass = false;
    const applyDark = () => {
      const d = smoothstep(dim.in) * (1 - smoothstep(dim.out));
      darkroom.style.opacity = d.toFixed(3);
      view.scan = d;
      floorEl.style.setProperty('--d', d.toFixed(3));
      floorEl.style.setProperty('--ink', mixInk(d));
      floorEl.style.setProperty('--ink-2', mixInk2(d));
      floorEl.style.setProperty('--ink-3', mixInk3(d));
      floorEl.style.setProperty('--hairline', mixLine(d));
      if (d > 0.5 !== darkClass) document.documentElement.classList.toggle('is-dark', (darkClass = d > 0.5));
    };
    const smoothstep = (x) => x * x * (3 - 2 * x);
    ScrollTrigger.create({
      trigger: '.floor',
      start: 'top 85%',
      end: 'top 25%',
      onUpdate: (self) => ((dim.in = self.progress), applyDark()),
      onRefresh: (self) => ((dim.in = self.progress), applyDark()),
    });
    ScrollTrigger.create({
      trigger: '.shop',
      start: 'top 80%',
      end: 'top 50%',
      onUpdate: (self) => ((dim.out = self.progress), applyDark()),
      onRefresh: (self) => ((dim.out = self.progress), applyDark()),
    });

    // ── 04: Swiss editorial pillars — hairline draws, then type settles ───
    if (!reduced) {
      gsap.from('.floor__head > *', {
        y: 32,
        autoAlpha: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: { trigger: '.floor__head', start: 'top 80%', once: true },
      });
      gsap.utils.toArray('.pillar').forEach((p) => {
        gsap
          .timeline({ scrollTrigger: { trigger: p, start: 'top 82%', once: true } })
          .from(p.querySelector('.pillar__rule'), { scaleX: 0, duration: 1.2, ease: 'expo.out' })
          .from(
            p.querySelectorAll('.pillar__k, .pillar__body > *, .pillar__metric, .pillar__specs'),
            { y: 22, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.06 },
            0.12
          );
      });
    }
    // ── 05: production-line plates wipe open once, swatch first, blueprint after ──
    if (!reduced) {
      gsap.utils.toArray('.line').forEach((line) => {
        gsap
          .timeline({ scrollTrigger: { trigger: line, start: 'top 82%', once: true } })
          .from(line.querySelector('.line__swatch'), { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.out' })
          .from(line.querySelector('.line__bp'), { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.out' }, 0.12)
          .from(line.querySelectorAll('.line__body > *'), { y: 20, autoAlpha: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05 }, 0.2);
      });
    }

    // ── Section rail state (created last so pin spacing is accounted for) ─
    // One tracker reads every section's start, so a jump or a pinned
    // section can never leave the rail on the wrong number.
    const marks = gsap.utils
      .toArray('[data-section]')
      .map((sec) => ScrollTrigger.create({ trigger: sec, start: 'top 55%' }));
    let last = -1;
    const track = (self) => {
      let idx = 0;
      marks.forEach((m, i) => {
        if (self.scroll() >= m.start) idx = i;
      });
      if (idx !== last) onSection((last = idx));
    };
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: track, onRefresh: track });
  }, root);
}
