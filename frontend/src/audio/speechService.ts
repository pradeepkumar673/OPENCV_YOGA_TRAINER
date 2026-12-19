export interface VoiceDescriptor {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface SpeechDispatchResult {
  spoken: boolean;
  status: 'speaking' | 'muted' | 'speech_unsupported' | 'voice_unavailable_fallback_text' | 'error';
  captionEn: string;
  captionTa: string;
  voiceName?: string;
  voiceLang?: string;
  notice?: string;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function listAvailableVoices(): VoiceDescriptor[] {
  if (!isSpeechSynthesisSupported()) return [];
  try {
    return window.speechSynthesis.getVoices().map((v) => ({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
    }));
  } catch {
    return [];
  }
}

export function selectBestVoiceForLanguage<
  T extends { lang: string; voiceURI: string; name: string },
>(voices: readonly T[], lang: 'en' | 'ta', preferredVoiceURI?: string): T | null {
  if (voices.length === 0) return null;

  if (preferredVoiceURI) {
    const manual = voices.find(
      (v) => v.voiceURI === preferredVoiceURI && v.lang.toLowerCase().startsWith(lang)
    );
    if (manual) return manual;
  }

  const localePrefs = lang === 'ta' ? ['ta-in', 'ta'] : ['en-in', 'en-gb', 'en-us', 'en'];

  for (const prefix of localePrefs) {
    const exact = voices.find((v) => v.lang.toLowerCase() === prefix);
    if (exact) return exact;
    const partial = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (partial) return partial;
  }

  return null;
}

let activeRemoteAudio: HTMLAudioElement | null = null;
let activeRemoteAudioUrl: string | null = null;
const remoteTtsBlobCache = new Map<string, Blob>();

export function stopRemoteAudio(): void {
  if (activeRemoteAudio) {
    try {
      activeRemoteAudio.pause();
      activeRemoteAudio.src = '';
    } catch {
      // Ignore audio cleanup errors
    }
    activeRemoteAudio = null;
  }
  if (activeRemoteAudioUrl) {
    try {
      URL.revokeObjectURL(activeRemoteAudioUrl);
    } catch {
      // Ignore revoke errors
    }
    activeRemoteAudioUrl = null;
  }
}

export async function playRemoteTamilVoiceFallback(options: {
  text: string;
  volume: number;
  onEnd?: () => void;
}): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return false;
  }
  const trimmed = options.text.trim();
  if (!trimmed) return false;

  try {
    stopRemoteAudio();
    let blob = remoteTtsBlobCache.get(trimmed);
    if (!blob) {
      const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, language: 'ta' }),
      });
      if (!res.ok) return false;
      blob = await res.blob();
      remoteTtsBlobCache.set(trimmed, blob);
    }

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, options.volume));
    activeRemoteAudio = audio;
    activeRemoteAudioUrl = url;

    audio.onended = () => {
      if (activeRemoteAudio === audio) stopRemoteAudio();
      options.onEnd?.();
    };
    audio.onerror = () => {
      if (activeRemoteAudio === audio) stopRemoteAudio();
      options.onEnd?.();
    };

    await audio.play();
    return true;
  } catch {
    stopRemoteAudio();
    return false;
  }
}

export function cancelAllSpeech(): void {
  stopRemoteAudio();
  if (typeof window === 'undefined' || typeof window.speechSynthesis?.cancel !== 'function') {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel failures cleanly
  }
}

export function speakCueText(options: {
  textEn: string;
  textTa: string;
  targetLanguage: 'en' | 'ta';
  muted: boolean;
  volume: number;
  preferredVoiceURI?: string;
  cancelPrevious?: boolean;
  onEnd?: () => void;
}): SpeechDispatchResult {
  if (options.muted) {
    return {
      spoken: false,
      status: 'muted',
      captionEn: options.textEn,
      captionTa: options.textTa,
      notice: 'Audio cues are muted — displaying English & Tamil captions on screen.',
    };
  }

  if (!isSpeechSynthesisSupported()) {
    return {
      spoken: false,
      status: 'speech_unsupported',
      captionEn: options.textEn,
      captionTa: options.textTa,
      notice: 'Web Speech API unavailable in this browser — showing visual captions.',
    };
  }

  let nativeVoices: SpeechSynthesisVoice[] = [];
  try {
    nativeVoices = window.speechSynthesis.getVoices();
  } catch {
    nativeVoices = [];
  }

  const matchedVoice = selectBestVoiceForLanguage(
    nativeVoices,
    options.targetLanguage,
    options.preferredVoiceURI
  );

  // Never pretend speech succeeded in Tamil if no Tamil voice exists
  if (options.targetLanguage === 'ta' && !matchedVoice) {
    return {
      spoken: false,
      status: 'voice_unavailable_fallback_text',
      captionEn: options.textEn,
      captionTa: options.textTa,
      notice:
        'Tamil (ta-IN) speech voice is not installed on this browser/device — displaying Tamil & English text cues instead.',
    };
  }

  // If browser has voices loaded and zero English voices exist either
  if (nativeVoices.length > 0 && !matchedVoice) {
    return {
      spoken: false,
      status: 'voice_unavailable_fallback_text',
      captionEn: options.textEn,
      captionTa: options.textTa,
      notice: `No ${options.targetLanguage.toUpperCase()} speech voice installed on this device — showing captions on screen.`,
    };
  }

  try {
    if (options.cancelPrevious !== false) {
      window.speechSynthesis.cancel();
    }

    const textToSpeak = options.targetLanguage === 'ta' ? options.textTa : options.textEn;
    const utterance = new window.SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = matchedVoice?.lang ?? (options.targetLanguage === 'ta' ? 'ta-IN' : 'en-IN');
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    utterance.volume = Math.max(0, Math.min(1, options.volume));
    utterance.rate = 0.94;
    utterance.pitch = 1.0;

    if (options.onEnd) {
      utterance.onend = () => options.onEnd?.();
      utterance.onerror = () => options.onEnd?.();
    }

    window.speechSynthesis.speak(utterance);

    return {
      spoken: true,
      status: 'speaking',
      captionEn: options.textEn,
      captionTa: options.textTa,
      voiceName: matchedVoice?.name ?? 'Default System Voice',
      voiceLang: utterance.lang,
    };
  } catch {
    return {
      spoken: false,
      status: 'error',
      captionEn: options.textEn,
      captionTa: options.textTa,
      notice: 'Speech playback was interrupted cleanly — showing text captions on screen.',
    };
  }
}
