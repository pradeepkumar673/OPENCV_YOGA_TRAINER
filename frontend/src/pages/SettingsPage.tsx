import { useEffect, useState } from 'react';
import { Settings, Volume2, VolumeX } from 'lucide-react';
import {
  isSpeechSynthesisSupported,
  listAvailableVoices,
  selectBestVoiceForLanguage,
  speakCueText,
  type SpeechDispatchResult,
  type VoiceDescriptor,
} from '../audio/speechService';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, Button, Select } from '../components/ui';
import { useVoiceStore } from '../store/useVoiceStore';
import type { UiLanguage } from '../theme/yogaCopy';

interface SettingsPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function SettingsPage({ language, onToggleLanguage }: SettingsPageProps) {
  const muted = useVoiceStore((s) => s.muted);
  const volume = useVoiceStore((s) => s.volume);
  const voiceLanguage = useVoiceStore((s) => s.voiceLanguage);
  const selectedVoiceURI = useVoiceStore((s) => s.selectedVoiceURI);
  const setMuted = useVoiceStore((s) => s.setMuted);
  const setVolume = useVoiceStore((s) => s.setVolume);
  const setVoiceLanguage = useVoiceStore((s) => s.setVoiceLanguage);
  const setSelectedVoiceURI = useVoiceStore((s) => s.setSelectedVoiceURI);

  const [voices, setVoices] = useState<VoiceDescriptor[]>(() => listAvailableVoices());
  const [testResult, setTestResult] = useState<SpeechDispatchResult | null>(null);

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return undefined;
    const handleVoicesChanged = () => setVoices(listAvailableVoices());
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
    };
  }, []);

  const tamilVoice = selectBestVoiceForLanguage(voices, 'ta');
  const englishVoice = selectBestVoiceForLanguage(voices, 'en');

  const runVoiceTest = (targetLang: 'en' | 'ta') => {
    const result = speakCueText({
      textEn: 'Breathe gently and keep both shoulders relaxed away from your ears.',
      textTa: 'மூச்சை மெதுவாக இழுத்து தோள்களைத் தளர்வாக வைத்திருக்கவும்.',
      targetLanguage: targetLang,
      muted,
      volume,
      preferredVoiceURI: selectedVoiceURI,
    });
    setTestResult(result);
  };

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </span>
            <Badge variant="gold">Voice & Sanctuary Settings</Badge>
            <Badge variant="blossom">EN / தமிழ் Audio + Text</Badge>
          </div>
          <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
            Preferences, Voice & Privacy Controls
          </h1>
          <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
            அமைப்புகள், தமிழ் / ஆங்கில குரல் மற்றும் தனியுரிமை
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
            Configure bilingual Web Speech voice matching, test device voice availability cleanly,
            and review local privacy protections.
          </p>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[5px_6px_0_rgba(170,137,80,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#14231B]">
                Bilingual Voice Coaching Controls (Web Speech API)
              </h2>
              <Badge surface="light" variant={tamilVoice ? 'moss' : 'gold'}>
                {tamilVoice ? `Tamil Ready (${tamilVoice.lang})` : 'Tamil Voice Not Installed'}
              </Badge>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Select
                surface="light"
                label="Preferred Spoken Language"
                value={voiceLanguage}
                onChange={(val) => setVoiceLanguage(val as 'en' | 'ta')}
                options={[
                  { value: 'en', label: 'English (en-IN / en-GB / en-US)' },
                  { value: 'ta', label: 'Tamil · தமிழ் (ta-IN)' },
                ]}
              />

              <Select
                surface="light"
                label="Preferred Browser Voice (Matching Language)"
                value={selectedVoiceURI}
                onChange={setSelectedVoiceURI}
                options={[
                  { value: '', label: 'Auto-match best available voice' },
                  ...voices
                    .filter((v) => v.lang.toLowerCase().startsWith(voiceLanguage))
                    .map((v) => ({
                      value: v.voiceURI,
                      label: `${v.name} (${v.lang})`,
                    })),
                ]}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#AA8950]/25 pt-4">
              <Button
                variant="outline"
                surface="light"
                size="sm"
                aria-pressed={muted}
                onClick={() => setMuted(!muted)}
              >
                {muted ? (
                  <>
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                    Unmute Audio Cues
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    Mute Audio Cues
                  </>
                )}
              </Button>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#14231B]">
                <span>Volume ({Math.round(volume * 100)}%)</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  aria-label="Coaching volume"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-32 accent-[#294C36]"
                />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap gap-3 border-t border-[#AA8950]/25 pt-4">
              <Button variant="primary" size="sm" onClick={() => runVoiceTest('en')}>
                Test English Voice
              </Button>
              <Button
                variant="outline"
                surface="light"
                size="sm"
                onClick={() => runVoiceTest('ta')}
              >
                Test Tamil (தமிழ்) Voice
              </Button>
            </div>

            {testResult && (
              <div className="mt-4">
                <Alert
                  variant={testResult.spoken ? 'success' : 'warning'}
                  title={
                    testResult.spoken
                      ? `Spoken via ${testResult.voiceName} (${testResult.voiceLang})`
                      : 'Text Caption Fallback Active'
                  }
                >
                  <div className="space-y-1">
                    {testResult.notice && <p className="font-semibold">{testResult.notice}</p>}
                    <p>{testResult.captionEn}</p>
                    <p className="font-tamil">{testResult.captionTa}</p>
                  </div>
                </Alert>
              </div>
            )}

            <p className="mt-4 text-xs text-[#5A5244]">
              <strong>Browser & Device Voice Limitations:</strong> Available voices depend on your
              operating system and browser speech pack (
              {englishVoice ? 'English voice detected' : 'No English voice detected'};{' '}
              {tamilVoice ? 'Tamil voice detected' : 'No Tamil voice detected'}). When Tamil speech
              is unavailable on a device, the app never reports success silently — accessible Tamil
              & English captions always appear automatically on screen.
            </p>
          </div>

          <Alert variant="success" title="Local-First Vision Privacy">
            Raw camera video is never uploaded or stored by default. Full JSON data export and
            account deletion controls complete in Step 13.
          </Alert>
        </div>
      </section>
    </PageShell>
  );
}
