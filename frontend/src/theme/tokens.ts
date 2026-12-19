export interface ColorToken {
  name: string;
  token: string;
  hex: string;
  role: string;
}

export const DESIGN_TOKENS = {
  colors: [
    {
      name: 'Primary Forest',
      token: '--color-primary',
      hex: '#315C47',
      role: 'Primary CTAs, active tabs, selected borders & clinical focus ring',
    },
    {
      name: 'Sage Green',
      token: '--color-sage-green',
      hex: '#779B83',
      role: 'Secondary brand accent, moderate alignment cues & wellness badges',
    },
    {
      name: 'Primary Container',
      token: '--color-primary-container',
      hex: '#DCE7DC',
      role: 'Active sidebar navigation pill & selected option wash',
    },
    {
      name: 'On Primary Container',
      token: '--color-on-primary-container',
      hex: '#1B382A',
      role: 'High-contrast ink on soft sage containers',
    },
    {
      name: 'Canvas Surface',
      token: '--color-surface',
      hex: '#F7F8F5',
      role: 'Primary clinical warm stone page backdrop',
    },
    {
      name: 'Surface Container',
      token: '--color-surface-container',
      hex: '#FFFFFF',
      role: 'Elevated cards, sidebar rail, form panels & modals',
    },
    {
      name: 'Surface Low',
      token: '--color-surface-container-low',
      hex: '#EFEFEB',
      role: 'Muted stat insets, precautions & secondary panels',
    },
    {
      name: 'On Surface',
      token: '--color-on-surface',
      hex: '#202824',
      role: 'Primary editorial & clinical ink',
    },
    {
      name: 'On Surface Variant',
      token: '--color-on-surface-variant',
      hex: '#58605B',
      role: 'Secondary helper copy, labels & muted metadata',
    },
    {
      name: 'Outline Variant',
      token: '--color-outline-variant',
      hex: '#DCE5DE',
      role: '1px structural card borders & panel dividers',
    },
    {
      name: 'Success Alignment',
      token: '--color-success',
      hex: '#65A47B',
      role: 'Optimal joint alignment ("green") & completed milestone markers',
    },
    {
      name: 'Warning Cue',
      token: '--color-warning',
      hex: '#E9B45B',
      role: 'Minor posture adjustment cues & plan impact advisories',
    },
    {
      name: 'Danger / Red Flag',
      token: '--color-danger',
      hex: '#D96B65',
      role: 'Red-flag screening blocks, unsafe posture stops & destructive actions',
    },
    {
      name: 'Camera Canvas',
      token: '--color-camera-canvas',
      hex: '#151D19',
      role: 'High-contrast dark live webcam & skeletal overlay viewport',
    },
  ] satisfies ColorToken[],
  typography: {
    display: {
      family: 'Plus Jakarta Sans / Noto Sans Tamil',
      cssVar: '--font-display',
      role: 'Headlines, section titles & clinical workspace headers',
    },
    sans: {
      family: 'Instrument Sans / Noto Sans Tamil',
      cssVar: '--font-sans',
      role: 'Accessible clinical prose, form labels & guided pose cues',
    },
    numeric: {
      family: 'Red Hat Mono (Tabular Lining)',
      cssVar: '--font-numeric',
      role: 'Joint angles, hold timers, FPS counters & trend telemetry',
    },
    tamil: {
      family: 'Noto Sans Tamil',
      cssVar: '--font-tamil',
      role: 'Tamil posture subtitles & bilingual accessibility guidance',
    },
  },
  spacingAndMotion: {
    sectionRhythm: '48px (--spacing-section)',
    cardPadding: '24px (--spacing-gutter-lg)',
    radii: '8px buttons/inputs · 12px cards · 16px modals · 9999px pills',
    motion: '150ms cubic-bezier(0.22, 1, 0.36, 1) with prefers-reduced-motion compliance',
  },
} as const;
