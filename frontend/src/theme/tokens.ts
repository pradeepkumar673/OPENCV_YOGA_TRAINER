export interface ColorToken {
  name: string;
  token: string;
  hex: string;
  role: string;
}

export const DESIGN_TOKENS = {
  colors: [
    {
      name: 'Deep Forest Green',
      token: '--color-forest-deep',
      hex: '#10271D',
      role: 'Primary dark sanctuary canvas, hero backdrop & alternating band',
    },
    {
      name: 'Dark Evergreen',
      token: '--color-evergreen',
      hex: '#183629',
      role: 'Elevated forest panels, buttons on cream & dark containers',
    },
    {
      name: 'Warm Cream',
      token: '--color-cream',
      hex: '#F3EBD8',
      role: 'Alternating editorial daylight sections & calm form surfaces',
    },
    {
      name: 'Soft Ivory',
      token: '--color-ivory',
      hex: '#FAF7EF',
      role: 'High-contrast text on forest green & crisp light cards',
    },
    {
      name: 'Muted Sage',
      token: '--color-sage',
      hex: '#8A9C79',
      role: 'Botanical foliage accents, secondary cues & subtle dividers',
    },
    {
      name: 'Natural Gold',
      token: '--color-gold',
      hex: '#B9A16A',
      role: 'Editorial eyebrows, thin rules, warm highlights & focus rings',
    },
    {
      name: 'Charcoal Ink',
      token: '--color-charcoal',
      hex: '#242923',
      role: 'Primary editorial typography on warm cream & ivory cards',
    },
    {
      name: 'Soft Red',
      token: '--color-safety-red',
      hex: '#C96D61',
      role: 'Red-flag safety warnings, pain spikes & destructive actions',
    },
  ] satisfies ColorToken[],
  typography: {
    display: {
      family: 'Cormorant Garamond / Noto Sans Tamil',
      cssVar: '--font-editorial',
      role: 'Large editorial headings, sanctuary titles & section headers',
    },
    sans: {
      family: 'DM Sans / Noto Sans Tamil',
      cssVar: '--font-sans',
      role: 'Clean body prose, labels, navigation & accessible guidance',
    },
    numeric: {
      family: 'Red Hat Mono (Tabular Lining)',
      cssVar: '--font-numeric',
      role: 'Joint angles, hold timers, accuracy metrics & telemetry',
    },
    tamil: {
      family: 'Noto Sans Tamil',
      cssVar: '--font-tamil',
      role: 'Tamil posture subtitles & bilingual voice captions',
    },
  },
  spacingAndMotion: {
    sectionRhythm: 'Alternating Deep Forest (#10271D) and Warm Cream (#F3EBD8) bands',
    branchTransitions:
      'Layered botanical tree branches overlapping section boundaries with gentle scroll parallax',
    radii: '6px buttons/inputs · 12px cards · 9999px pills',
    motion: 'Restrained organic parallax & fade-ins with full prefers-reduced-motion support',
  },
} as const;
