/** Private-label kit: folded tee in a polybag, woven neck label, hang tag, embroidery hoop. */
export default function LabelKit({ color }) {
  return (
    <svg className="tee kit" viewBox="0 0 400 440" role="img" aria-label="Private-label packaging kit" xmlns="http://www.w3.org/2000/svg">
      {/* polybag */}
      <rect x="64" y="96" width="232" height="300" rx="14" fill="#fff" fillOpacity="0.55" stroke="#111827" strokeOpacity="0.08" />
      {/* folded tee */}
      <rect x="88" y="128" width="184" height="236" rx="8" fill={color} />
      <path d="M150 128 C160 150 200 150 210 128" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="3" />
      <rect x="88" y="128" width="184" height="236" rx="8" fill="url(#kit-light)" />
      {/* woven label */}
      <rect x="160" y="150" width="40" height="22" rx="2" fill="#111827" />
      <path d="M166 161h28" stroke="#F8F9FA" strokeWidth="2" strokeDasharray="3 2" />
      {/* embroidery hoop */}
      <circle cx="180" cy="262" r="38" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="2 4" />
      <path d="M164 262c6-12 26-12 32 0s-16 16-16 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      {/* hang tag */}
      <path d="M296 120 C318 120 330 136 326 160" fill="none" stroke="#111827" strokeOpacity="0.4" strokeWidth="1.5" />
      <g transform="rotate(8 330 230)">
        <rect x="300" y="160" width="64" height="118" rx="8" fill="#F8F9FA" stroke="#111827" strokeOpacity="0.12" />
        <circle cx="332" cy="176" r="5" fill="none" stroke="#111827" strokeOpacity="0.4" />
        <rect x="312" y="200" width="40" height="5" rx="2" fill="#111827" />
        <rect x="312" y="212" width="28" height="4" rx="2" fill="#111827" fillOpacity="0.35" />
        <rect x="312" y="246" width="40" height="18" rx="2" fill="none" stroke="#111827" strokeOpacity="0.35" />
      </g>
      <defs>
        <linearGradient id="kit-light" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#000" stopOpacity="0.15" />
        </linearGradient>
      </defs>
    </svg>
  );
}
