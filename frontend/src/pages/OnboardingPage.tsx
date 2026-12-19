import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { OnboardingInputSchema, type OnboardingInput } from '@yoga/shared';
import { apiRequest } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { Alert, Badge, Button, Dialog, Input, Select, Skeleton, useToast } from '../components/ui';

interface OnboardingApiData {
  profile: {
    displayName: string;
    ageRange: string | null;
    preferredLanguage: 'en' | 'ta';
    units: 'metric' | 'imperial';
    reducedMotion: boolean;
    highContrast: boolean;
  } | null;
  consents: Array<{
    consentType: 'camera' | 'data_processing' | 'clinician_clearance_ack';
    consentVersion: string;
    granted: boolean;
    grantedAt: string | null;
    revokedAt: string | null;
  }>;
}

export function OnboardingPage({
  language,
  onToggleLanguage,
  onApplyLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
  onApplyLanguage: (lang: UiLanguage) => void;
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [loading, setLoading] = useState(Boolean(accessToken));
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [consentAudit, setConsentAudit] = useState<OnboardingApiData['consents']>([]);

  const form = useForm<OnboardingInput>({
    resolver: zodResolver(OnboardingInputSchema),
    defaultValues: {
      displayName: '',
      ageRange: '30-44',
      preferredLanguage: language,
      units: 'metric',
      reducedMotion: false,
      highContrast: false,
      cameraConsentGranted: false,
      dataProcessingConsentGranted: true,
    },
  });

  useEffect(() => {
    if (!accessToken) {
      return undefined;
    }

    const controller = new AbortController();
    apiRequest<{ data: OnboardingApiData }>('/api/me/onboarding', {
      accessToken,
      onUnauthorized: markSessionExpired,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        const { profile, consents } = res.data;
        setConsentAudit(consents);

        const camConsent = consents.find((c) => c.consentType === 'camera');
        const dataConsent = consents.find((c) => c.consentType === 'data_processing');

        if (profile) {
          form.reset({
            displayName: profile.displayName,
            ageRange: (profile.ageRange as OnboardingInput['ageRange']) || '30-44',
            preferredLanguage: profile.preferredLanguage,
            units: profile.units,
            reducedMotion: profile.reducedMotion,
            highContrast: profile.highContrast,
            cameraConsentGranted: Boolean(camConsent?.granted && !camConsent.revokedAt),
            dataProcessingConsentGranted: Boolean(dataConsent?.granted && !dataConsent.revokedAt),
          });
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setApiError(err instanceof Error ? err.message : 'Unable to load onboarding settings.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [accessToken, form, markSessionExpired]);

  async function onSubmit(values: OnboardingInput) {
    setApiError(null);
    setSaving(true);
    try {
      const res = await apiRequest<{ data: OnboardingApiData }>('/api/me/onboarding', {
        method: 'PUT',
        body: values,
        accessToken,
        onUnauthorized: markSessionExpired,
      });
      setConsentAudit(res.data.consents);
      onApplyLanguage(values.preferredLanguage);
      showToast('Preferences & versioned consent saved.', 'success');
      navigate('/assessment');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save onboarding.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRevokeDataConsent() {
    setApiError(null);
    try {
      await apiRequest('/api/me/consent', {
        method: 'PUT',
        body: { consentType: 'data_processing', granted: false },
        accessToken,
        onUnauthorized: markSessionExpired,
      });
      form.setValue('dataProcessingConsentGranted', false);
      showToast('Data-processing consent revoked.', 'warning');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to revoke consent.');
    }
  }

  return (
    <WorkspaceShell
      title="Onboarding & Consent"
      subtitle="Step 1 of Entry • Preferences, Accessibility & Privacy Consent"
      language={language}
      onToggleLanguage={onToggleLanguage}
      maxWidthClass="max-w-4xl"
      headerActions={<Badge variant="forest">Step 1 of 2</Badge>}
    >
      {apiError && (
        <Alert variant="error" title="Could Not Save Preferences">
          {apiError}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : (
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-6 rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 sm:p-8"
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#556348] uppercase">
              01 — PROFILE &amp; LANGUAGE
            </p>
            <h2 className="font-editorial mt-1 text-3xl font-semibold text-[#10271D]">
              Personal Preferences
            </h2>
            <p className="mt-1 text-sm text-[#242923]/75">
              Basic details calibrate pacing, coaching language, and accessible display preferences.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Display Name"
              hint="Why we ask: personalises greetings without needing your full legal name."
              error={form.formState.errors.displayName?.message}
              {...form.register('displayName')}
            />

            <Controller
              control={form.control}
              name="ageRange"
              render={({ field }) => (
                <Select
                  label="Age Range"
                  value={field.value}
                  onChange={field.onChange}
                  hint="Why we ask: keeps mobility pacing conservative without storing birth date."
                  options={[
                    { value: '18-29', label: '18–29' },
                    { value: '30-44', label: '30–44' },
                    { value: '45-59', label: '45–59' },
                    { value: '60-74', label: '60–74' },
                    { value: '75+', label: '75+' },
                    { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                  ]}
                />
              )}
            />

            <Controller
              control={form.control}
              name="preferredLanguage"
              render={({ field }) => (
                <Select
                  label="Coaching Language"
                  value={field.value}
                  onChange={field.onChange}
                  hint="Why we ask: selects English or Tamil cues and voice synthesis."
                  options={[
                    { value: 'en', label: 'English (EN)' },
                    { value: 'ta', label: 'Tamil (தமிழ்)' },
                  ]}
                />
              )}
            />

            <Controller
              control={form.control}
              name="units"
              render={({ field }) => (
                <Select
                  label="Measurement Units"
                  value={field.value}
                  onChange={field.onChange}
                  hint="Why we ask: formats distance/height cues comfortably."
                  options={[
                    { value: 'metric', label: 'Metric (cm / kg)' },
                    { value: 'imperial', label: 'Imperial (in / lb)' },
                  ]}
                />
              )}
            />
          </div>

          <div className="space-y-3 border-t border-[#242923]/10 pt-5">
            <h3 className="font-editorial text-2xl font-semibold text-[#10271D]">
              Accessibility &amp; Explicit Consents
            </h3>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/60 p-3.5 text-sm text-[#242923]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded accent-[#183629]"
                {...form.register('reducedMotion')}
              />
              <span>
                <strong>Prefer reduced motion</strong> — minimizes animated transitions during
                sessions.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#242923]/12 bg-[#F3EBD8]/60 p-3.5 text-sm text-[#242923]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded accent-[#183629]"
                {...form.register('highContrast')}
              />
              <span>
                <strong>High-contrast guidance labels</strong> — strengthens form cues during live
                sessions.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#8A9C79]/45 bg-[#E6ECE0]/60 p-3.5 text-sm text-[#242923]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded accent-[#183629]"
                {...form.register('cameraConsentGranted')}
              />
              <span>
                <strong>Local Camera Posture Consent (v1.0.0)</strong> — optional. Allows
                browser-local MediaPipe landmark estimation during sessions; raw video is never
                uploaded or saved.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#8A9C79]/45 bg-[#E6ECE0]/60 p-3.5 text-sm text-[#242923]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded accent-[#183629]"
                {...form.register('dataProcessingConsentGranted')}
              />
              <span>
                <strong>Wellness Data Processing Consent (v1.0.0)</strong> — required to save your
                intake, pain logs, and session progress privately under your account.
              </span>
            </label>
          </div>

          {consentAudit.length > 0 && (
            <div className="rounded-lg border border-[#DCE5DE] bg-[#EFEFEB] p-4 text-xs text-[#202824]">
              <p className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#315C47]" aria-hidden="true" />
                <span>Recorded Consent Versions</span>
              </p>
              <ul className="mt-2 space-y-1">
                {consentAudit.map((c) => (
                  <li key={`${c.consentType}-${c.consentVersion}`}>
                    <code className="font-mono">{c.consentType}</code> (v{c.consentVersion}):{' '}
                    {c.granted && !c.revokedAt ? 'Granted' : 'Revoked'}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE5DE] pt-4">
            <Button variant="outline" size="sm" onClick={() => setRevokeDialogOpen(true)}>
              Revoke Data Consent
            </Button>
            <Button type="submit" loading={saving} leftIcon={CheckCircle2}>
              Save Preferences &amp; Continue to Intake
            </Button>
          </div>
        </form>
      )}

      <Dialog
        open={revokeDialogOpen}
        heading="Revoke Data-Processing Consent?"
        description="Revoking data-processing consent pauses saving intake or session records until re-granted."
        confirmLabel="Revoke Consent"
        confirmVariant="destructive"
        onConfirm={() => void handleRevokeDataConsent()}
        onClose={() => setRevokeDialogOpen(false)}
      >
        <p className="text-xs text-[#58605B]">
          You can re-grant consent anytime from Onboarding or Settings.
        </p>
      </Dialog>
    </WorkspaceShell>
  );
}
