import { useEffect, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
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
  playRemoteTamilVoiceFallback,
  selectBestVoiceForLanguage,
  speakCueText,
  type SpeechDispatchResult,
  type VoiceDescriptor,
} from '../audio/speechService';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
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
  const authUser = useAuthStore((s) => s.user);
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
    const textEn = 'Breathe gently and keep both shoulders relaxed away from your ears.';
    const textTa = 'மூச்சை மெதுவாக இழுத்து தோள்களைத் தளர்வாக வைத்திருக்கவும்.';
    const result = speakCueText({
      textEn,
      textTa,
      targetLanguage: targetLang,
      muted,
      volume,
      preferredVoiceURI: selectedVoiceURI,
    });
    if (targetLang === 'ta' && result.status === 'voice_unavailable_fallback_text' && !muted) {
      setTestResult({
        ...result,
        spoken: true,
        status: 'speaking',
        voiceName: 'SanaMotion Neural Tamil (ta-IN)',
        voiceLang: 'ta-IN',
        notice: 'Playing Tamil neural voice via SanaMotion Audio.',
      });
      void playRemoteTamilVoiceFallback({ text: textTa, volume }).then((ok) => {
        if (!ok) {
          setTestResult(result);
        }
      });
      return;
    }
    setTestResult(result);
  };

  async function handleToggleConsent(
    consentType: 'camera' | 'data_processing' | 'clinician_clearance_ack',
    nextGranted: boolean
  ) {
    if (!accessToken) return;
    setUpdatingConsent(consentType);
    try {
      await updatePrivacyConsentApi(consentType, nextGranted, accessToken, markSessionExpired);
      const updated = await fetchPrivacySummaryApi(accessToken, markSessionExpired);
      setPrivacySummary(updated);
      showToast(
        `${CONSENT_LABELS[consentType]} ${nextGranted ? 'enabled' : 'revoked'}.`,
        nextGranted ? 'success' : 'warning'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update consent.', 'error');
    } finally {
      setUpdatingConsent(null);
    }
  }

  async function handleExportJson() {
    if (!accessToken) return;
    setExportingData(true);
    try {
      const blob = await downloadPrivacyExportBlob(accessToken);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `yoga-therapy-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      showToast('Personal wellness data JSON downloaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExportingData(false);
    }
  }

  async function handleDeleteAccount() {
    if (!accessToken) return;
    setDeletingAccount(true);
    try {
      await deleteAccountPrivacyApi(accessToken, markSessionExpired);
      showToast('Account and personal wellness records deleted.', 'success');
      setDeleteDialogOpen(false);
      await signOut();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete account.', 'error');
    } finally {
      setDeletingAccount(false);
    }
  }

  const voiceOptions = [
    { value: '', label: 'Auto-select best browser voice' },
    ...voices.map((v) => ({
      value: v.voiceURI,
      label: `${v.name} (${v.lang})${v.localService ? ' • Local' : ''}`,
    })),
  ];

  const speechSupported = isSpeechSynthesisSupported();

  return (
    <WorkspaceShell
      title="Settings"
      subtitle="Account, voice guidance, camera privacy, and data controls"
      language={language}
      onToggleLanguage={onToggleLanguage}
      maxWidthClass="max-w-4xl"
    >
      {/* Account & Language */}
      <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
        <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
          Account &amp; Language
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#10271D]">Account Email</p>
            <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 px-3.5 py-2.5 text-sm text-[#10271D]">
              {authUser?.email || 'Guest Preview Mode'}
            </div>
          </div>
          <Select
            label="Voice Guidance Language"
            value={voiceLanguage}
            onChange={(val) => setVoiceLanguage(val === 'ta' ? 'ta' : 'en')}
            options={[
              { value: 'en', label: 'English (Calm Clinical)' },
              { value: 'ta', label: 'தமிழ் (Tamil)' },
            ]}
          />
        </div>
      </section>

      {/* Voice Audio Guidance */}
      <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
              Voice Guidance &amp; Audio Controls
            </h2>
            <p className="text-xs text-[#242923]/75">
              Single-cue posture coaching in English or தமிழ் with on-screen captions always on.
            </p>
          </div>
          <Badge variant={muted ? 'stone' : 'moss'}>
            {muted ? 'Audio Muted (Captions Active)' : 'Voice Active'}
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#242923]/75">Audio Playback</span>
              <Button variant="outline" size="sm" onClick={() => setMuted(!muted)}>
                {muted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> Unmute Audio
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Mute Audio
                  </>
                )}
              </Button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#242923]/75">
                <label htmlFor="settings-volume">Voice Volume</label>
                <span className="font-mono font-semibold text-[#10271D]">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <input
                id="settings-volume"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="mt-1.5 w-full cursor-pointer accent-[#183629]"
              />
            </div>
          </div>

          <div className="space-y-3">
            <Select
              label="Browser Speech Voice"
              value={selectedVoiceURI}
              onChange={setSelectedVoiceURI}
              options={voiceOptions}
            />
            <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3 text-xs text-[#242923]/75">
              <p>
                <strong>English:</strong>{' '}
                {englishVoice ? `${englishVoice.name} (${englishVoice.lang})` : 'Browser default'}
              </p>
              <p className="mt-1">
                <strong>Tamil (தமிழ்):</strong>{' '}
                {tamilVoice
                  ? `${tamilVoice.name} (${tamilVoice.lang})`
                  : 'No Tamil OS/browser voice detected — captions always visible'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t border-[#242923]/12 pt-4">
          <Button variant="primary" size="sm" onClick={() => runVoiceTest('en')}>
            Test English Voice
          </Button>
          <Button variant="outline" size="sm" onClick={() => runVoiceTest('ta')}>
            Test Tamil Voice (தமிழ்)
          </Button>
          {!speechSupported && (
            <span className="self-center text-xs text-[#242923]/75">
              Web Speech API unavailable here; visual captions remain active.
            </span>
          )}
        </div>

        {testResult && (
          <Alert
            variant={testResult.spoken ? 'success' : 'info'}
            title={`Voice Check (${testResult.status})`}
          >
            Caption displayed:{' '}
            <strong>
              {testResult.captionTa && voiceLanguage === 'ta'
                ? testResult.captionTa
                : testResult.captionEn}
            </strong>
            {testResult.captionTa && (
              <span className="font-tamil ml-2 text-[#242923]/75">({testResult.captionTa})</span>
            )}
          </Alert>
        )}
      </section>

      {/* Camera & Privacy Center */}
      <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-title flex items-center gap-2 text-base font-semibold text-[#10271D]">
              <ShieldCheck className="h-4 w-4 text-[#183629]" aria-hidden="true" />
              Session, Camera &amp; Privacy Controls
            </h2>
            <p className="text-xs text-[#242923]/75">
              Webcam frames stay strictly on-device. Manage consents and personal exports below.
            </p>
          </div>
          <Badge variant="moss">
            <Camera className="h-3 w-3" aria-hidden="true" />
            Camera Permission: {cameraPermStatus}
          </Badge>
        </div>

        {privacySummary && privacySummary.counts ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3 text-xs">
                <span className="block text-[#242923]/75">Sessions Saved</span>
                <strong className="font-mono mt-1 block text-base text-[#10271D]">
                  {privacySummary.counts.sessions}
                </strong>
              </div>
              <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3 text-xs">
                <span className="block text-[#242923]/75">Pain Logs</span>
                <strong className="font-mono mt-1 block text-base text-[#10271D]">
                  {privacySummary.counts.painLogs}
                </strong>
              </div>
              <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3 text-xs">
                <span className="block text-[#242923]/75">PDF Reports</span>
                <strong className="font-mono mt-1 block text-base text-[#10271D]">
                  {privacySummary.counts.reports}
                </strong>
              </div>
              <div className="rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/65 p-3 text-xs">
                <span className="block text-[#242923]/75">Language</span>
                <strong className="font-mono mt-1 block text-base text-[#10271D]">
                  {(privacySummary.profile?.preferredLanguage ?? 'en').toUpperCase()}
                </strong>
              </div>
            </div>

            <div className="divide-y divide-[#DCE5DE] border-t border-[#242923]/12">
              {(['camera', 'data_processing', 'clinician_clearance_ack'] as const).map((ctype) => {
                const record = (privacySummary.consents ?? []).find((c) => c.consentType === ctype);
                const isGranted = Boolean(record?.granted && !record?.revokedAt);
                return (
                  <div
                    key={ctype}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <span className="font-medium text-[#10271D]">{CONSENT_LABELS[ctype]}</span>
                      <span className="block text-[#242923]/75">
                        Version {record?.consentVersion ?? '1.0.0'} •{' '}
                        {isGranted ? 'Granted' : 'Revoked / Not Granted'}
                      </span>
                    </div>
                    <Button
                      variant={isGranted ? 'outline' : 'primary'}
                      size="sm"
                      disabled={updatingConsent === ctype}
                      onClick={() => void handleToggleConsent(ctype, !isGranted)}
                    >
                      {isGranted ? 'Revoke' : 'Grant'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#242923]/75">
            Sign in to view stored consent versions, export your JSON archive, or manage account
            deletion.
          </p>
        )}
      </section>

      {/* Data Management & Destructive Actions */}
      <section className="space-y-4 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
        <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">Data Management</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="outline"
              size="sm"
              loading={exportingData}
              disabled={!accessToken}
              onClick={() => void handleExportJson()}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export Health Data (JSON)
            </Button>
            <Link to="/report">
              <Button variant="outline" size="sm">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                One-Page PDF Summary
              </Button>
            </Link>
          </div>

          <Button
            variant="destructive"
            size="sm"
            disabled={!accessToken}
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete Account
          </Button>
        </div>
      </section>

      <Dialog
        open={deleteDialogOpen}
        heading="Delete Account?"
        description="This permanently removes your health profile, therapy plan, pain logs, and session history. This action cannot be undone."
        confirmLabel={deletingAccount ? 'Deleting…' : 'Confirm Deletion'}
        confirmVariant="destructive"
        autoCloseOnConfirm={false}
        onConfirm={() => void handleDeleteAccount()}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <div className="flex items-start gap-2 rounded-lg border border-[#C96D61] bg-[#F9EAE8] p-3 text-xs text-[#6E2A22]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            All stored records for this account will be deleted. Export your JSON archive first if
            needed.
          </span>
        </div>
      </Dialog>
    </WorkspaceShell>
  );
}
