import { useId } from 'react';

/** Procedural flat-lay tee illustration. Colour-driven, with weave + drape shading. */
export default function Tee({ color, dark = false, boxy = false, jacquard = false }) {
  const id = useId().replace(/:/g, '');
  const body =
    'M142 44 C158 64 178 72 200 72 C222 72 242 64 258 44 L326 70 C344 77 356 88 366 104 L392 150 C396 158 393 166 385 170 L338 192 C330 196 322 192 319 184 L312 168 L314 404 C314 414 307 420 297 420 L103 420 C93 420 86 414 86 404 L88 168 L81 184 C78 192 70 196 62 192 L15 170 C7 166 4 158 8 150 L34 104 C44 88 56 77 74 70 Z';

  return (
    <svg className="tee" viewBox="0 0 400 440" role="img" aria-label="Essential tee" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id={`jq-${id}`} width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 9 L9 0 L18 9 L9 18 Z" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.2" />
          <circle cx="9" cy="9" r="1.6" fill="#fff" fillOpacity="0.18" />
        </pattern>
        <pattern id={`weave-${id}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="transparent" />
          <rect x="0" y="0" width="2" height="1.6" fill={dark ? '#fff' : '#000'} opacity="0.05" />
          <rect x="2" y="2" width="2" height="1.6" fill={dark ? '#fff' : '#000'} opacity="0.05" />
        </pattern>
        <linearGradient id={`light-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.12 : 0.28} />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity={dark ? 0.3 : 0.12} />
        </linearGradient>
        <radialGradient id={`fold-${id}`} cx="0.62" cy="0.58" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={boxy ? 'translate(-20 0) scale(1.1 1)' : undefined}>
      <path d={body} fill={color} />
      <path d={body} fill={`url(#weave-${id})`} />
      {jacquard && <path d={body} fill={`url(#jq-${id})`} />}
      <path d={body} fill={`url(#light-${id})`} />
      <path d={body} fill={`url(#fold-${id})`} />
      {/* drape folds */}
      <path d="M150 210 C170 260 160 320 176 390" stroke="#000" strokeOpacity="0.06" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M248 150 C232 220 252 300 238 380" stroke="#fff" strokeOpacity={dark ? 0.06 : 0.22} strokeWidth="8" fill="none" strokeLinecap="round" />
      {/* collar rib */}
      <path d="M142 44 C158 64 178 72 200 72 C222 72 242 64 258 44" stroke="#000" strokeOpacity="0.14" strokeWidth="9" fill="none" />
      <path d="M146 40 C162 58 180 64 200 64 C220 64 238 58 254 40" stroke="#fff" strokeOpacity={dark ? 0.1 : 0.35} strokeWidth="2" fill="none" />
      {/* sleeve hems + body hem stitch */}
      <path d="M22 162 L72 186" stroke="#000" strokeOpacity="0.1" strokeWidth="2" strokeDasharray="3 3" />
      <path d="M378 162 L328 186" stroke="#000" strokeOpacity="0.1" strokeWidth="2" strokeDasharray="3 3" />
      <path d="M92 404 L308 404" stroke="#000" strokeOpacity="0.1" strokeWidth="2" strokeDasharray="3 3" />
      </g>
    </svg>
  );
}
