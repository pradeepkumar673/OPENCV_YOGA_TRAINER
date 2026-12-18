import { useEffect, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  deleteAccountPrivacyApi,
  downloadPrivacyExportBlob,
  fetchPrivacySummaryApi,
  updatePrivacyConsentApi,
  type PrivacySummaryDto,
} from '../api/privacy';
import {
  isSpeechSynthesisSupported,
  listAvailableVoices,
  selectBestVoiceForLanguage,
  speakCueText,
  type SpeechDispatchResult,
  type VoiceDescriptor,
} from '../audio/speechService';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, Button, Dialog, Select, useToast } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import { useVoiceStore } from '../store/useVoiceStore';
import type { UiLanguage } from '../theme/yogaCopy';

interface SettingsPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

const CONSENT_LABELS: Record<'camera' | 'data_processing' | 'clinician_clearance_ack', string> = {
  camera: 'Local Browser Camera Access',
  data_processing: 'Wellness Data Processing & History Persistence',
  clinician_clearance_ack: 'Non-Medical Guidance & Clinician Clearance Acknowledgment',
};

export function SettingsPage({ language, onToggleLanguage }: SettingsPageProps) {
  const { showToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);
  const signOut = useAuthStore((s) => s.signOut);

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

  const [cameraPermStatus, setCameraPermStatus] = useState<string>('checking');
  const [privacySummary, setPrivacySummary] = useState<PrivacySummaryDto | null>(null);
  const [updatingConsent, setUpdatingConsent] = useState<string | null>(null);
  const [exportingData, setExportingData] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (!isSpeechSynthesisSupported()) return undefined;
    const handleVoicesChanged = () => setVoices(listAvailableVoices());
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' as PermissionName })
        .then((res) => {
          if (active) setCameraPermStatus(res.state);
        })
        .catch(() => {
          if (active) setCameraPermStatus('prompt');
        });
    } else {
      Promise.resolve().then(() => {
        if (active) setCameraPermStatus('unavailable');
      });
    }

    if (accessToken) {
      fetchPrivacySummaryApi(accessToken, markSessionExpired)
        .then((summary) => {
          if (active) setPrivacySummary(summary);
        })
        .catch(() => {
          // Leave summary null cleanly if DB/API is offline
        });
    }

    return () => {
      active = false;
    };
  }, [accessToken, markSessionExpired]);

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

  async function handleToggleConsent(
    consentType: 'camera' | 'data_processing' | 'clinician_clearance_ack',
    granted: boolean
  ) {
    if (!accessToken) return;
    setUpdatingConsent(consentType);
    try {
      const updated = await updatePrivacyConsentApi(
        consentType,
        granted,
        accessToken,
        markSessionExpired
      );
      setPrivacySummary((prev) =>
        prev
          ? {
              ...prev,
              consents: [updated, ...prev.consents.filter((c) => c.consentType !== consentType)],
            }
          : prev
      );
      showToast(
        granted
          ? `${CONSENT_LABELS[consentType]} granted.`
          : `${CONSENT_LABELS[consentType]} revoked.`,
        granted ? 'success' : 'warning'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update consent.', 'error');
    } finally {
      setUpdatingConsent(null);
    }
  }

  async function handleExportAllData() {
    if (!accessToken) return;
    setExportingData(true);
    try {
      const blob = await downloadPrivacyExportBlob(accessToken);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `yoga-privacy-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      showToast('Personal JSON privacy export downloaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to export data.', 'error');
    } finally {
      setExportingData(false);
    }
  }

  async function handleConfirmDeleteAccount() {
    if (!accessToken) return;
    setDeletingAccount(true);
    try {
      await deleteAccountPrivacyApi(accessToken, markSessionExpired);
      setDeleteDialogOpen(false);
      await signOut();
      showToast('Account and all personal wellness data deleted cleanly.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  }

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
              <Settings className="h-5 w-5" aria-hidden="true" />
            </span>
            <Badge variant="gold">Voice & Sanctuary Settings</Badge>
            <Badge variant="blossom">Privacy Center</Badge>
          </div>
          <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
            Preferences, Voice &amp; Privacy Controls
          </h1>
          <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
            அமைப்புகள், தமிழ் / ஆங்கில குரல் மற்றும் தனியுரிமை மையம்
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
            Configure bilingual Web Speech voice matching, inspect camera permissions, review or
            revoke explicit consents, export personal JSON data, and manage account deletion.
          </p>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          {/* Voice Settings Card */}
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
              <strong>Browser &amp; Device Voice Limitations:</strong> Available voices depend on
              your operating system and browser speech pack (
              {englishVoice ? 'English voice detected' : 'No English voice detected'};{' '}
              {tamilVoice ? 'Tamil voice detected' : 'No Tamil voice detected'}). When Tamil speech
              is unavailable on a device, the app never reports success silently — accessible Tamil
              &amp; English captions always appear automatically on screen.
            </p>
          </div>

          {/* Privacy Center Card */}
          <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[5px_6px_0_rgba(170,137,80,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#14231B]">
                <ShieldCheck className="h-5 w-5 text-[#294C36]" aria-hidden="true" />
                Privacy Center, Consents &amp; Data Ownership
              </h2>
              <Badge surface="light" variant={cameraPermStatus === 'granted' ? 'moss' : 'gold'}>
                <Camera className="mr-1 h-3 w-3" aria-hidden="true" />
                Camera Permission: {cameraPermStatus}
              </Badge>
            </div>

            <div className="mt-3 rounded-lg border border-[#294C36]/40 bg-[#F2E9D5] p-4 text-xs text-[#211F1B]">
              <p className="font-semibold text-[#14231B]">On-Device Vision Guarantee</p>
              <p className="mt-1">
                Webcam frames are processed strictly inside browser memory using local MediaPipe
                WASM. Zero images, video recordings, or raw landmark streams are transmitted to
                APIs, logs, analytics, or storage, and all camera tracks stop when ending a session,
                leaving <code>/session</code>, or signing out.
              </p>
            </div>

            {/* Consent Review / Revoke Controls */}
            <div className="mt-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                Versioned Consents
              </h3>
              {(['camera', 'data_processing', 'clinician_clearance_ack'] as const).map((ctype) => {
                const record = privacySummary?.consents.find((c) => c.consentType === ctype);
                const isGranted = Boolean(record?.granted && !record?.revokedAt);
                return (
                  <div
                    key={ctype}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#AA8950]/45 bg-[#FFFDF8] p-3 text-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-[#14231B]">{CONSENT_LABELS[ctype]}</strong>
                        <Badge surface="light" variant={isGranted ? 'moss' : 'stone'}>
                          {isGranted ? 'Granted' : 'Not Granted / Revoked'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5A5244]">
                        {record
                          ? `Version ${record.consentVersion} · Updated ${new Date(record.updatedAt).toLocaleString()}`
                          : 'No consent timestamp recorded yet.'}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant={isGranted ? 'outline' : 'primary'}
                        surface="light"
                        size="sm"
                        disabled={!accessToken || updatingConsent === ctype}
                        onClick={() => void handleToggleConsent(ctype, !isGranted)}
                      >
                        {isGranted ? 'Revoke Consent' : 'Grant Consent'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Retention & Export / Report / Deletion Actions */}
            <div className="mt-5 border-t border-[#AA8950]/25 pt-4 text-xs">
              <p className="text-[#5A5244]">
                <strong>Retention Policy:</strong>{' '}
                {privacySummary?.retentionPolicy.defaultRetentionSummary ??
                  'Account records remain stored until you export or delete your account; generated PDFs expire from signed links after 120 seconds.'}
                {privacySummary && (
                  <>
                    {' '}
                    Current stored items: <strong>{privacySummary.counts.sessions}</strong>{' '}
                    session(s), <strong>{privacySummary.counts.painLogs}</strong> pain log(s),{' '}
                    <strong>{privacySummary.counts.reports}</strong> private PDF report(s).
                  </>
                )}
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!accessToken || exportingData}
                  onClick={() => void handleExportAllData()}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {exportingData ? 'Preparing JSON Export…' : 'Export Personal Data (JSON)'}
                </Button>

                <Link to="/report">
                  <Button variant="outline" surface="light" size="sm">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Manage / Delete PDF Reports
                  </Button>
                </Link>

                <Button
                  variant="destructive"
                  size="sm"
                  disabled={!accessToken}
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Account &amp; Data
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Dialog
        open={deleteDialogOpen}
        heading="Permanently Delete Account & Wellness Data?"
        description="This immediately removes your profile, health intake, session history, pain logs, private PDF reports, and authentication identity."
        cancelLabel="Keep Account"
        confirmLabel={deletingAccount ? 'Deleting Account…' : 'Confirm Permanent Deletion'}
        confirmVariant="destructive"
        autoCloseOnConfirm={false}
        onConfirm={() => void handleConfirmDeleteAccount()}
        onClose={() => !deletingAccount && setDeleteDialogOpen(false)}
      >
        <div className="flex items-start gap-2 rounded-lg border border-[#9D4029]/50 bg-[#9D4029]/10 p-3 text-xs text-[#6B2717]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Consider clicking <strong>Export Personal Data (JSON)</strong> first if you want a copy
            for personal or physiotherapist records before deletion.
          </span>
        </div>
      </Dialog>
    </PageShell>
  );
}
