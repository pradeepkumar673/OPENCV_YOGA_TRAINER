export interface ColorToken {
  name: string;
  token: string;
  hex: string;
  role: string;
}

export const DESIGN_TOKENS = {
  colors: [
    {
      name: 'Dark Forest',
      token: '--color-dark-forest',
      hex: '#14231B',
      role: 'Primary sanctuary canvas, hero backdrop, camera stage & footer',
    },
    {
      name: 'Deep Forest',
      token: '--color-deep-forest',
      hex: '#203B2B',
      role: 'Elevated wellness panels, active nav & therapy containers',
    },
    {
      name: 'Forest Green',
      token: '--color-forest-green',
      hex: '#294C36',
      role: 'Optimal posture ("green") feedback & active sanctuary highlights',
    },
    {
      name: 'Moss Green',
      token: '--color-moss-green',
      hex: '#718A5D',
      role: 'Secondary muscle highlights, calm progress & verified badges',
    },
    {
      name: 'Parchment',
      token: '--color-parchment',
      hex: '#F1E8D2',
      role: 'Daylight editorial sections, intake flow & pose library grid',
    },
    {
      name: 'Aged Paper',
      token: '--color-aged-paper',
      hex: '#E5D7B9',
      role: 'Sticky header surface, nested cards & clinical report preview',
    },
    {
      name: 'Warm Ivory',
      token: '--color-warm-ivory',
      hex: '#FAF6EC',
      role: 'High-contrast text on dark forest & crisp light card backgrounds',
    },
    {
      name: 'Ink Black',
      token: '--color-ink-black',
      hex: '#211F1B',
      role: 'Editorial ink typography & crisp borders on parchment cards',
    },
    {
      name: 'Antique Gold',
      token: '--color-antique-gold',
      hex: '#AA8950',
      role: 'Caution/amber posture accents, gilded rules & hold timer rings',
    },
    {
      name: 'Vermilion',
      token: '--color-vermilion',
      hex: '#A94C36',
      role: 'Red-flag safety stops, pain spikes & urgent clinical alerts',
    },
    {
      name: 'Blossom Pink',
      token: '--color-blossom-pink',
      hex: '#E9A6B7',
      role: 'Focus-visible rings, breath-pace accents & floral highlights',
    },
    {
      name: 'Soft Petal',
      token: '--color-soft-petal',
      hex: '#F4C8D2',
      role: 'Gentle restorative accents & ambient drifting blossom petals',
    },
  ] satisfies ColorToken[],
  typography: {
    display: {
      family: 'Chakra Petch / Space Grotesk / Noto Sans Tamil',
      cssVar: '--font-display',
      role: 'Sanctuary headings, pose titles & section headers',
    },
    sans: {
      family: 'Space Grotesk / Noto Sans Tamil',
      cssVar: '--font-sans',
      role: 'Readable wellness instructions, intake labels & guidance prose',
    },
    numeric: {
      family: 'JetBrains Mono (Tabular Lining)',
      cssVar: '--font-numeric',
      role: 'Joint angles, hold timers, pain ratings & trend metrics',
    },
    tamil: {
      family: 'Noto Sans Tamil',
      cssVar: '--font-tamil',
      role: 'Grapheme-safe Tamil voice & bilingual posture cues',
    },
  },
  spacing: {
    section: '4rem',
    card: '1.25rem',
    containerMax: '80rem',
  },
  radii: {
    sm: '4px',
    md: '8px',
    lg: '14px',
  },
  shadows: {
    forest: '0 18px 42px -16px rgba(10, 18, 13, 0.72)',
    parchment: '0 14px 34px -14px rgba(33, 31, 27, 0.24)',
    gold: '5px 6px 0 rgba(170, 137, 80, 0.48)',
  },
  zIndex: {
    sticky: 40,
    popover: 50,
    modal: 60,
    toast: 70,
    intro: 200,
  },
  motion: {
    fastMs: 150,
    normalMs: 260,
    slowMs: 520,
  },
  breakpoints: {
    mobile: '360px',
    tablet: '768px',
    desktop: '1440px',
  },
} as const;
