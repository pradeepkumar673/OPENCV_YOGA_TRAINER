import { createContext, useContext } from 'react';

/**
 * Editable visual constants for the Torii Shrine Intro.
 * Modify text copy, act colors, or duration here to customize the intro anytime.
 */
export const SHRINE_INTRO_CONFIG = {
  durationMs: 16000,
  text: {
    leftScroll: 'இன்று இணைந்ததற்கு நன்றி என் இணையதளத்திற்கு வரவேற்கிறேன் படைப்புகளை ஆராய்ந்து தொடர்பு கொள்ளுங்கள்',
    leftTeluguScroll: 'ఈరోజు చేరినందుకు ధన్యవాదాలు నా సైటుకు హృదయపూర్వక స్వాగతం నా కొత్త పనులను చూసి సంప్రదించండి',
    rightJapaneseScroll: '本日はようこそ私のサイトへ ぜひ最新作を見てつながりましょう',
    rightMalayalamScroll:
      'ഇന്ന് എന്നോടൊപ്പം ചേർന്നതിന് നന്ദി എന്റെ വെബ്സൈറ്റിലേക്ക് ഹൃദയം നിറഞ്ഞ സ്വാഗതം പുതിയ സൃഷ്ടികൾ കണ്ട് ബന്ധപ്പെടുക',
    climaxTitle: '光の女神となる',
    loadingPrefix: 'LOADING',
    welcomeSubtitleJa: 'プラディープ・クマール司令官が歓迎します',
    welcomeSubtitleRu: 'Коммандер ПрадипКумар приветствует вас',
    welcomeSubtitleHe: 'קומנדר פראדיפ קומאר מברך אתכם',
    welcomeSubtitle: 'cmdr. PradeepKumar welcomes you',
    finaleEnglish: 'WELCOME',
    finaleJapanese: 'ようこそ',
    finaleTamil: 'வணக்கம்',
    backendConnectingText: 'Please wait, the backend is connecting...',
  },
  palette: {
    act1Crimson: [169, 64, 44], // Vivid Website Vermilion (#A94C36) crimson stage
    act2Sapphire: [28, 84, 62], // Luminous Emerald Deep Forest (#203B2B boosted)
    act3IndigoSky: [16, 28, 22], // Dark Forest midnight storm (#14231B)
    act3SakuraLake: [233, 166, 183], // Blossom Pink temple tank (#E9A6B7)
    act4MonoSky: [84, 92, 86], // Weathered Silver-Slate storm sky
    act4SilverLake: [229, 215, 185], // Aged Paper & Parchment mist (#E5D7B9)
    toriiNeon: '#AA8950',
  },
};

export const ToriiIntroContext = createContext({
  isOpen: false,
  replayIntro: () => {},
  dismissIntro: () => {},
  registerHostLifecycle: () => () => {},
  markComponentsReady: () => {},
});

export function useToriiIntro() {
  return useContext(ToriiIntroContext);
}
