import type { ItemCategory } from '../config'

interface IllustrationTheme {
  bgStart: string
  bgEnd: string
  accent: string
  badge: string
  glyph: string
}

const CATEGORY_THEMES: Record<ItemCategory, IllustrationTheme> = {
  Electronics: {
    bgStart: '#eff6ff',
    bgEnd: '#dbeafe',
    accent: '#2563eb',
    badge: '#1d4ed8',
    glyph: `
      <rect x="85" y="45" width="150" height="96" rx="14" fill="#ffffff" stroke="#93c5fd" stroke-width="3"/>
      <rect x="97" y="57" width="126" height="72" rx="8" fill="#dbeafe"/>
      <circle cx="160" cy="93" r="18" fill="#2563eb" opacity="0.18"/>
      <path d="M150 93h20M160 83v20" stroke="#2563eb" stroke-width="3" stroke-linecap="round"/>
      <rect x="65" y="145" width="190" height="12" rx="6" fill="#93c5fd"/>
    `,
  },
  'ID Cards': {
    bgStart: '#f5f3ff',
    bgEnd: '#ede9fe',
    accent: '#7c3aed',
    badge: '#6d28d9',
    glyph: `
      <rect x="75" y="50" width="170" height="105" rx="14" fill="#ffffff" stroke="#c4b5fd" stroke-width="3"/>
      <rect x="93" y="72" width="40" height="48" rx="8" fill="#ddd6fe"/>
      <circle cx="113" cy="89" r="9" fill="#7c3aed" opacity="0.45"/>
      <path d="M99 112c3-7 25-7 28 0" fill="#7c3aed" opacity="0.45"/>
      <rect x="146" y="75" width="80" height="10" rx="5" fill="#7c3aed" opacity="0.35"/>
      <rect x="146" y="95" width="60" height="8" rx="4" fill="#c4b5fd"/>
      <rect x="146" y="111" width="72" height="8" rx="4" fill="#ddd6fe"/>
      <rect x="93" y="132" width="133" height="8" rx="4" fill="#ede9fe"/>
    `,
  },
  Books: {
    bgStart: '#ecfdf5',
    bgEnd: '#d1fae5',
    accent: '#059669',
    badge: '#047857',
    glyph: `
      <rect x="86" y="48" width="148" height="108" rx="12" fill="#ffffff" stroke="#6ee7b7" stroke-width="3"/>
      <path d="M160 48v108" stroke="#6ee7b7" stroke-width="3"/>
      <rect x="102" y="68" width="42" height="8" rx="4" fill="#10b981" opacity="0.45"/>
      <rect x="102" y="84" width="36" height="6" rx="3" fill="#a7f3d0"/>
      <rect x="102" y="96" width="40" height="6" rx="3" fill="#a7f3d0"/>
      <rect x="176" y="68" width="42" height="8" rx="4" fill="#10b981" opacity="0.45"/>
      <rect x="176" y="84" width="38" height="6" rx="3" fill="#a7f3d0"/>
      <rect x="176" y="96" width="32" height="6" rx="3" fill="#a7f3d0"/>
      <rect x="176" y="114" width="28" height="24" rx="4" fill="#d1fae5"/>
    `,
  },
  Clothing: {
    bgStart: '#fffbeb',
    bgEnd: '#fef3c7',
    accent: '#d97706',
    badge: '#b45309',
    glyph: `
      <path d="M120 52l20-8c12 10 28 10 40 0l20 8 26 24-18 20-16-12v72H128V84l-16 12-18-20 26-24z" fill="#ffffff" stroke="#fcd34d" stroke-width="3" stroke-linejoin="round"/>
      <path d="M142 50c10 12 26 12 36 0" fill="none" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
      <rect x="148" y="92" width="24" height="24" rx="5" fill="#fef3c7" stroke="#fbbf24" stroke-width="2"/>
    `,
  },
  Others: {
    bgStart: '#f1f5f9',
    bgEnd: '#e2e8f0',
    accent: '#475569',
    badge: '#334155',
    glyph: `
      <rect x="92" y="54" width="136" height="96" rx="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <circle cx="136" cy="94" r="18" fill="#e2e8f0"/>
      <path d="M148 106l36 28" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
      <circle cx="188" cy="78" r="10" fill="#cbd5e1"/>
      <rect x="114" y="124" width="44" height="8" rx="4" fill="#cbd5e1"/>
    `,
  },
}

export function createCategoryIllustration(
  category: ItemCategory,
  subtitle?: string,
): string {
  const theme = CATEGORY_THEMES[category]
  const safeLabel = (subtitle ?? category)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .slice(0, 32)

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${theme.bgStart}"/>
          <stop offset="100%" stop-color="${theme.bgEnd}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="20" fill="url(#bg)"/>
      <circle cx="48" cy="34" r="24" fill="${theme.accent}" opacity="0.06"/>
      <circle cx="280" cy="170" r="36" fill="${theme.accent}" opacity="0.08"/>
      ${theme.glyph}
      <text x="160" y="182" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" fill="${theme.badge}">${safeLabel}</text>
    </svg>
  `.trim()

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
