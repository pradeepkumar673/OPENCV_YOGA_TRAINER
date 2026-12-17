export type UiLanguage = 'en' | 'ta';

export const YOGA_COPY = {
  brandTitle: {
    en: 'AI Yoga Therapy Coach',
    ta: 'யோகா நல வழிகாட்டி',
  },
  brandSubtitle: {
    en: 'Botanical Wellness Sanctuary',
    ta: 'இயற்கை நல பயிற்சி நிலையம்',
  },
  heroEyebrow: {
    en: 'Condition-Aware Yoga & Posture Guidance',
    ta: 'உடல் நிலைக்கேற்ற யோகா மற்றும் தோரணை வழிகாட்டுதல்',
  },
  heroHeadlineLine1: {
    en: 'BREATHE DEEPLY.',
    ta: 'ஆழமாக சுவாசியுங்கள்.',
  },
  heroHeadlineLine2: {
    en: 'MOVE SAFELY.',
    ta: 'பாதுகாப்பாக நகருங்கள்.',
  },
  nonDiagnosticBadge: {
    en: 'Non-Diagnostic Wellness Prototype',
    ta: 'மருத்துவ கண்டறிதல் அல்லாத நல முன்மாதிரி',
  },
} as const;

export const SANCTUARY_INTRO_CONFIG = {
  durationMs: 7500,
  sessionStorageKey: 'yoga_sanctuary_intro_done',
  text: {
    tamilStream: 'ஆரோக்கியம் சமநிலை அமைதி மூச்சு இயக்கம் நலம்',
    englishStream: 'BREATHE MOVE RESTORE BALANCE CALM',
    loadingPrefix: 'PREPARING SANCTUARY',
    welcomeEn: 'Welcome to Your Calm Practice',
    welcomeTa: 'உங்கள் அமைதியான பயிற்சிக்கு நல்வரவு',
    finaleEnglish: 'WELCOME',
    finaleTamil: 'வணக்கம்',
  },
  palette: {
    act1Vermilion: [169, 76, 54] as [number, number, number],
    act2Emerald: [32, 59, 43] as [number, number, number],
    act3ForestNight: [20, 35, 27] as [number, number, number],
    act3Blossom: [233, 166, 183] as [number, number, number],
    act4ParchmentMist: [229, 215, 185] as [number, number, number],
  },
};

/**
 * Segments Tamil text into full grapheme clusters using Intl.Segmenter
 * so combining vowel signs and pulli never detach into orphaned glyphs.
 */
export function segmentTamilGraphemes(text: string): string[] {
  if (!text) return [];
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter('ta', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(cleaned), (s) => s.segment).filter(
      (g) => g.trim().length > 0
    );
  }

  const matches = cleaned.match(/[\u0B80-\u0BFF][\u0B82\u0BBE-\u0BCD\u0BD7]*/g);
  return matches ?? [];
}
