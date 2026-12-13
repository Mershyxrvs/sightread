import { useId } from 'react';

/** SightRead logo: staff lines + a single note on a coral glass tile. */
export default function LogoMark({ size = 44 }: { size?: number }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="SightRead logo: a musical note on staff lines">
      <defs>
        <linearGradient id={`lg-${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#36D7F7" />
          <stop offset="0.52" stopColor="#14B8DE" />
          <stop offset="1" stopColor="#0783A8" />
        </linearGradient>
        <linearGradient id={`gl-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#035A73" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="58" height="58" rx="17" fill={`url(#lg-${gid})`} />
      <rect x="3" y="3" width="58" height="58" rx="17" fill={`url(#gl-${gid})`} />
      {/* staff lines */}
      <g stroke="#FFF7F2" strokeWidth="3" strokeLinecap="round" opacity="0.92">
        <line x1="13" y1="25" x2="51" y2="25" />
        <line x1="13" y1="33" x2="51" y2="33" />
        <line x1="13" y1="41" x2="51" y2="41" />
      </g>
      {/* note: stem + flag + head */}
      <path d="M42 46 V18" stroke="#FFF7F2" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M42 18 C47 20 50 23 50 28 C47 25 44 24 42 24 Z" fill="#FFF7F2" />
      <ellipse cx="35" cy="47" rx="8" ry="5.6" fill="#FFF7F2" transform="rotate(-18 35 47)" />
    </svg>
  );
}
