import { useId } from 'react'

/**
 * ConnectXGEN brand mark — a 3D-styled speech bubble with an interlocked
 * connection "X". Rendered as SVG so it stays crisp at every size.
 */
export default function BrandLogo({ size = 64, animated = false, glow = false, className }) {
  const uid = useId().replace(/[:]/g, '')
  const gradientId = `cxg-gradient-${uid}`
  const shineId = `cxg-shine-${uid}`
  const glowId = `cxg-glow-${uid}`
  const glossId = `cxg-gloss-${uid}`
  const bubbleShadowId = `cxg-bubble-shadow-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label="ConnectXGEN logo"
      className={className}
      style={glow ? { filter: 'drop-shadow(0 12px 32px rgba(16, 185, 129, 0.45))' } : undefined}
    >
      <defs>
        <linearGradient id={gradientId} x1="14" y1="8" x2="82" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34F5B0" />
          <stop offset="45%" stopColor="#12B886" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={shineId} x1="20" y1="14" x2="68" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#6EE7B7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={glossId} cx="30%" cy="18%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id={bubbleShadowId} x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="2.4" stdDeviation="2.4" floodColor="#04110D" floodOpacity="0.35" />
        </filter>
      </defs>

      {animated && (
        <g opacity="0.55">
          <circle cx="48" cy="48" r="44" fill={`url(#${glowId})`}>
            <animate attributeName="r" values="38;46;38" dur="3.2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.25;0.65;0.25" dur="3.2s" repeatCount="indefinite" />
          </circle>
        </g>
      )}

      <rect x="4" y="4" width="88" height="88" rx="26" fill={`url(#${gradientId})`} />
      <rect x="10" y="10" width="76" height="76" rx="22" fill="none" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.5" />
      <rect x="13" y="13" width="70" height="34" rx="18" fill={`url(#${glossId})`} />
      <path d="M18 30C18 21.163 25.163 14 34 14h31c8.837 0 16 7.163 16 16v18c0 8.837-7.163 16-16 16H52l-9.8 9.07c-2.36 2.185-6.2.513-6.2-2.79V63.2C28.6 61.98 22 54.62 22 45.8V30h-4z" fill="#FFFFFF" fillOpacity="0.14" />
      <path
        d="M28 35.5a7.5 7.5 0 0 1 7.5-7.5h25a7.5 7.5 0 0 1 7.5 7.5v15a7.5 7.5 0 0 1-7.5 7.5H50l-8.1 7.49c-1.9 1.76-5 .414-5-2.25V58.46A7.5 7.5 0 0 1 30 51.5v-16z"
        fill="#FFFFFF"
        filter={`url(#${bubbleShadowId})`}
      />
      <path d="M28 35.5a7.5 7.5 0 0 1 7.5-7.5h25a7.5 7.5 0 0 1 7.5 7.5v6H28v-6z" fill={`url(#${shineId})`} />
      <path
        d="M40 34.5l16 17m0-17l-16 17"
        stroke="#0B7A5A"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
        opacity="0.95"
      />
      <circle cx="38.5" cy="33.5" r="2.6" fill="#0B7A5A" />
      <circle cx="58" cy="33.5" r="2.6" fill="#0B7A5A" />
      <circle cx="38.5" cy="52.8" r="2.6" fill="#0B7A5A" />
      <circle cx="58" cy="52.8" r="2.6" fill="#0B7A5A" />
    </svg>
  )
}

export function BrandWordmark({ color = 'inherit', size = 22 }) {
  return (
    <span style={{ fontWeight: 800, letterSpacing: '-0.04em', fontSize: size, color }}>
      Connect
      <span style={{ color: '#12B886' }}>XGEN</span>
    </span>
  )
}
