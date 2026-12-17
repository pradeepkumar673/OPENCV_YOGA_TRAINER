import { create } from 'zustand';

export interface VoicePreferencesState {
  muted: boolean;
  volume: number; // 0..1
  voiceLanguage: 'en' | 'ta';
  selectedVoiceURI: string;
  autoSpeakCues: boolean;
  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
  setVoiceLanguage: (lang: 'en' | 'ta') => void;
  setSelectedVoiceURI: (uri: string) => void;
  setAutoSpeakCues: (enabled: boolean) => void;
}

export const useVoiceStore = create<VoicePreferencesState>((set) => ({
  muted: false,
  volume: 0.85,
  voiceLanguage: 'en',
  selectedVoiceURI: '',
  autoSpeakCues: true,
  setMuted: (muted) => set({ muted }),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  setVoiceLanguage: (voiceLanguage) => set({ voiceLanguage, selectedVoiceURI: '' }),
  setSelectedVoiceURI: (selectedVoiceURI) => set({ selectedVoiceURI }),
  setAutoSpeakCues: (autoSpeakCues) => set({ autoSpeakCues }),
}));
