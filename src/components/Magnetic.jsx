import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Magnetic button: the shell is pulled toward the cursor, the label follows
 * a little further for a layered parallax feel. Springs back on leave.
 */
export default function Magnetic({ as: Tag = 'button', strength = 0.35, className = '', children, ...props }) {
  const ref = useRef(null);
  const inner = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(hover: none)').matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
    const ixTo = gsap.quickTo(inner.current, 'x', { duration: 0.6, ease: 'power3.out' });
    const iyTo = gsap.quickTo(inner.current, 'y', { duration: 0.6, ease: 'power3.out' });

    const move = (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      xTo(dx * strength);
      yTo(dy * strength);
      ixTo(dx * strength * 0.45);
      iyTo(dy * strength * 0.45);
    };
    const leave = () => {
      gsap.to([el, inner.current], { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' });
    };

    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [strength]);

  return (
    <Tag ref={ref} className={`magnetic ${className}`} data-cursor="hover" {...props}>
      <span ref={inner} className="magnetic__inner">
        {children}
      </span>
    </Tag>
  );
}
