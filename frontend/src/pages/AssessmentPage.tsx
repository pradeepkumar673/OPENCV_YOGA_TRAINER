import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Save, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  evaluateSafetyGate,
  INTAKE_CONDITION_OPTIONS,
  IntakeDraftSchema,
  IntakeFormSchema,
  RED_FLAG_DEFINITIONS,
  type IntakeSubmissionInput,
  type SafetyGateEvaluation,
} from '@yoga/shared';
import { apiRequest } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, Button, Select, Skeleton, Textarea, useToast } from '../components/ui';

const LIMITATION_OPTIONS = [
  { value: 'avoid_kneeling', label: 'Avoid kneeling pressure' },
  { value: 'avoid_floor_transitions', label: 'Avoid getting up/down from floor' },
  { value: 'limited_overhead_reach', label: 'Limited overhead arm reach' },
  { value: 'balance_support_needed', label: 'Need wall or chair balance support' },
  { value: 'seated_preferred', label: 'Prefer seated practices' },
] as const;

interface IntakeApiResponse {
  intake: {
    status: 'draft' | 'submitted';
    primaryGoal: IntakeSubmissionInput['primaryGoal'];
    selectedConditions: IntakeSubmissionInput['selectedConditions'];
    currentPainRating: number;
    movementLimitations: IntakeSubmissionInput['movementLimitations'];
    isPregnant: boolean;
    isPostSurgery: boolean;
    clinicianClearanceConfirmed: boolean;
    limitationNote?: string | null;
    redFlags: IntakeSubmissionInput['redFlags'];
    nonMedicalClearanceAcknowledged: boolean;
    updatedAt: string;
  } | null;
  safetyGate: SafetyGateEvaluation | null;
}

function defaultRedFlags(): IntakeSubmissionInput['redFlags'] {
  return RED_FLAG_DEFINITIONS.map((def) => ({ flagCode: def.code, positive: false }));
}

function describePainScale(score: number): string {
  if (score === 0) return '0 — No pain';
  if (score <= 3) return `${score}/10 — Mild discomfort`;
  if (score <= 6) return `${score}/10 — Moderate discomfort`;
  if (score === 7) return '7/10 — Notable discomfort (proceed cautiously)';
  return `${score}/10 — Severe pain (session planning paused)`;
}

export function AssessmentPage({
  language,
  onToggleLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
}) {
  const { showToast } = useToast();
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [loading, setLoading] = useState(Boolean(accessToken));
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [intakeStatusLabel, setIntakeStatusLabel] = useState<'new' | 'draft' | 'submitted'>('new');
  const [serverEvaluation, setServerEvaluation] = useState<SafetyGateEvaluation | null>(null);

  const form = useForm<IntakeSubmissionInput>({
    resolver: zodResolver(IntakeFormSchema),
    defaultValues: {
      primaryGoal: 'mobility_comfort',
      selectedConditions: [],
      currentPainRating: 0,
      movementLimitations: [],
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      limitationNote: '',
      redFlags: defaultRedFlags(),
      nonMedicalClearanceAcknowledged: false,
    },
  });

  const watchedValues = useWatch({ control: form.control });
  const livePreviewGate = evaluateSafetyGate({
    selectedConditions: watchedValues.selectedConditions ?? [],
    currentPainRating: watchedValues.currentPainRating ?? 0,
    isPregnant: watchedValues.isPregnant ?? false,
    isPostSurgery: watchedValues.isPostSurgery ?? false,
    clinicianClearanceConfirmed: watchedValues.clinicianClearanceConfirmed ?? false,
    redFlags: (watchedValues.redFlags ?? []).filter(
      (
        item
      ): item is {
        flagCode: IntakeSubmissionInput['redFlags'][number]['flagCode'];
        positive: boolean;
      } => Boolean(item?.flagCode) && typeof item?.positive === 'boolean'
    ),
  });

  useEffect(() => {
    if (!accessToken) {
      return undefined;
    }

    const controller = new AbortController();
    apiRequest<{ data: IntakeApiResponse }>('/api/intake/current', {
      accessToken,
      onUnauthorized: markSessionExpired,
      signal: controller.signal,
    })
      .then((res) => {
        if (controller.signal.aborted) return;
        const { intake, safetyGate } = res.data;
        if (intake) {
          setIntakeStatusLabel(intake.status);
          setServerEvaluation(safetyGate);
          form.reset({
            primaryGoal: intake.primaryGoal,
            selectedConditions: intake.selectedConditions,
            currentPainRating: intake.currentPainRating,
            movementLimitations: intake.movementLimitations,
            isPregnant: intake.isPregnant,
            isPostSurgery: intake.isPostSurgery,
            clinicianClearanceConfirmed: intake.clinicianClearanceConfirmed,
            limitationNote: intake.limitationNote ?? '',
            redFlags:
              intake.redFlags.length === RED_FLAG_DEFINITIONS.length
                ? intake.redFlags
                : defaultRedFlags(),
            nonMedicalClearanceAcknowledged:
              intake.nonMedicalClearanceAcknowledged as unknown as true,
          });
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setApiError(err instanceof Error ? err.message : 'Unable to load saved intake.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [accessToken, form, markSessionExpired]);

  async function handleSaveDraft() {
    setApiError(null);
    const current = form.getValues();
    const parsed = IntakeDraftSchema.safeParse(current);
    if (!parsed.success) {
      setApiError('Please check draft fields before saving.');
      return;
    }

    setSavingDraft(true);
    try {
      const res = await apiRequest<{ data: IntakeApiResponse }>('/api/intake/draft', {
        method: 'PUT',
        body: parsed.data,
        accessToken,
        onUnauthorized: markSessionExpired,
      });
      setIntakeStatusLabel('draft');
      setServerEvaluation(res.data.safetyGate);
      showToast('Intake draft saved securely.', 'success');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSavingDraft(false);
    }
  }

  async function onSubmit(values: IntakeSubmissionInput) {
    setApiError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ data: IntakeApiResponse }>('/api/intake/submit', {
        method: 'POST',
        body: values,
        accessToken,
        onUnauthorized: markSessionExpired,
      });
      setIntakeStatusLabel('submitted');
      setServerEvaluation(res.data.safetyGate);
      showToast('Health intake submitted and safety gate evaluated.', 'info');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to submit intake.');
    } finally {
      setSubmitting(false);
    }
  }

  const displayedEvaluation = serverEvaluation ?? livePreviewGate;
  const showClearanceSection = livePreviewGate.requiresClinicianClearance;

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="gold">Step 2 of Entry • Safety Gate</Badge>
            <Badge variant="blossom">
              Status:{' '}
              {intakeStatusLabel === 'new'
                ? 'Not Submitted'
                : intakeStatusLabel === 'draft'
                  ? 'Draft Resumed'
                  : 'Submitted'}
            </Badge>
          </div>
          <h1 className="font-display mt-3 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
            Health Intake &amp; Red-Flag Screening
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#C9D2C4]">
            Answer calmly and honestly. Any positive red-flag response or unconfirmed clinician
            clearance automatically pauses session planning for your safety.
          </p>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6">
          <Alert variant="warning" title="Important: Not Medical Clearance">
            Completing this wellness questionnaire does <strong>not</strong> constitute medical
            clearance or clinical diagnosis. Do not include unnecessary sensitive medical records.
          </Alert>

          {apiError && (
            <Alert variant="error" title="Intake Error">
              {apiError}
            </Alert>
          )}

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
          ) : (
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              noValidate
              className="parchment-card space-y-6 rounded-xl p-6"
            >
              {/* 1. Primary Goal & Pain Rating */}
              <div className="grid gap-6 md:grid-cols-2">
                <Controller
                  control={form.control}
                  name="primaryGoal"
                  render={({ field }) => (
                    <Select
                      label="Primary Wellness Goal"
                      surface="light"
                      value={field.value}
                      onChange={field.onChange}
                      options={[
                        { value: 'mobility_comfort', label: 'Gentle Mobility & Comfort' },
                        { value: 'stress_calm', label: 'Stress Relief & Calm Breathing' },
                        { value: 'gentle_strength', label: 'Gentle Supported Strength' },
                        { value: 'posture_awareness', label: 'Daily Posture Awareness' },
                      ]}
                    />
                  )}
                />

                <div>
                  <label
                    htmlFor="intake-pain-rating"
                    className="mb-1.5 block text-xs font-semibold tracking-wider text-[#5A5244] uppercase"
                  >
                    Current Pain Rating (0–10 Scale)
                  </label>
                  <input
                    id="intake-pain-rating"
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    className="w-full accent-[#A94C36]"
                    {...form.register('currentPainRating', { valueAsNumber: true })}
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#5A5244]">
                    <span>0 (None)</span>
                    <span className="font-numeric font-bold text-[#14231B]">
                      {describePainScale(watchedValues.currentPainRating ?? 0)}
                    </span>
                    <span>10 (Worst)</span>
                  </div>
                </div>
              </div>

              {/* 2. Selected Conditions */}
              <div className="border-t border-[#AA8950]/30 pt-4">
                <h2 className="font-display text-base font-bold text-[#14231B]">
                  Conditions or Focus Areas (Select any that apply)
                </h2>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {INTAKE_CONDITION_OPTIONS.map((opt) => {
                    const selected = watchedValues.selectedConditions ?? [];
                    const checked = selected.includes(opt.slug);
                    return (
                      <label
                        key={opt.slug}
                        className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#AA8950]/45 bg-[#F1E8D2] p-3 text-xs text-[#211F1B]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...selected, opt.slug]
                              : selected.filter((s) => s !== opt.slug);
                            form.setValue('selectedConditions', next, { shouldValidate: true });
                            if (opt.slug === 'pregnancy') {
                              form.setValue('isPregnant', e.target.checked);
                            }
                            if (opt.slug === 'post-surgery-recovery') {
                              form.setValue('isPostSurgery', e.target.checked);
                            }
                          }}
                          className="mt-0.5 h-4 w-4 accent-[#203B2B]"
                        />
                        <span>
                          <strong className="block">{opt.labelEn}</strong>
                          <span className="font-tamil text-[#5A5244]">{opt.labelTa}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* 3. Pregnancy / Post-Surgery Context & Clinician Clearance */}
              <div className="space-y-3 rounded-xl border border-[#AA8950]/50 bg-[#E5D7B9]/70 p-4">
                <h2 className="font-display text-base font-bold text-[#14231B]">
                  Pregnancy &amp; Post-Surgery Context
                </h2>
                <div className="flex flex-wrap gap-5 text-xs text-[#211F1B]">
                  <label className="inline-flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#203B2B]"
                      {...form.register('isPregnant')}
                    />
                    <span>Currently pregnant</span>
                  </label>
                  <label className="inline-flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#203B2B]"
                      {...form.register('isPostSurgery')}
                    />
                    <span>Recovering from surgery</span>
                  </label>
                </div>

                {showClearanceSection && (
                  <label className="flex items-start gap-2.5 rounded-lg border border-[#A94C36]/45 bg-[#FAF6EC] p-3 text-xs text-[#211F1B]">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-[#A94C36]"
                      {...form.register('clinicianClearanceConfirmed')}
                    />
                    <span>
                      <strong>Clinician Clearance Confirmation:</strong> I confirm that my doctor,
                      obstetrician, surgeon, or physiotherapist has explicitly cleared me for gentle
                      yoga movement. (If uncertain or awaiting clearance, leave unchecked —
                      automated personalised session generation will stay paused safely.)
                    </span>
                  </label>
                )}
              </div>

              {/* 4. Movement Limitations */}
              <div className="border-t border-[#AA8950]/30 pt-4">
                <h2 className="font-display text-base font-bold text-[#14231B]">
                  Movement Limitations
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {LIMITATION_OPTIONS.map((lim) => {
                    const current = watchedValues.movementLimitations ?? [];
                    const active = current.includes(lim.value);
                    return (
                      <label
                        key={lim.value}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                          active
                            ? 'border-[#203B2B] bg-[#203B2B] text-[#FAF6EC]'
                            : 'border-[#AA8950]/50 bg-[#F1E8D2] text-[#211F1B]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...current, lim.value]
                              : current.filter((v) => v !== lim.value);
                            form.setValue('movementLimitations', next);
                          }}
                          className="h-3.5 w-3.5 accent-[#E9A6B7]"
                        />
                        <span>{lim.label}</span>
                      </label>
                    );
                  })}
                </div>

                <div className="mt-3">
                  <Textarea
                    label="Optional Movement Note (Avoid personal identifiers)"
                    surface="light"
                    maxLength={240}
                    placeholder="e.g., Right knee prefers chair support..."
                    error={form.formState.errors.limitationNote?.message}
                    {...form.register('limitationNote')}
                  />
                </div>
              </div>

              {/* 5. Deterministic Red-Flag Screening */}
              <div className="space-y-3 rounded-xl border-2 border-[#A94C36]/55 bg-[#FAF6EC] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display inline-flex items-center gap-2 text-base font-bold text-[#14231B]">
                    <ShieldAlert className="h-4 w-4 text-[#A94C36]" aria-hidden="true" />
                    <span>Red-Flag Safety Screening</span>
                  </h2>
                  <Badge variant="stone" surface="light">
                    Demo Rules
                  </Badge>
                </div>
                <p className="text-xs text-[#5A5244]">
                  Answering <strong>Yes</strong> to any item stops automated session planning so you
                  can consult a healthcare professional safely.
                </p>

                <div className="space-y-2.5">
                  {RED_FLAG_DEFINITIONS.map((def, idx) => {
                    const currentAnswer = watchedValues.redFlags?.[idx]?.positive ?? false;
                    return (
                      <div
                        key={def.code}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-[#AA8950]/40 bg-[#F1E8D2]/70 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="text-xs text-[#211F1B]">
                          <p className="font-bold">{def.labelEn}</p>
                          <p className="font-tamil text-[#5A5244]">{def.labelTa}</p>
                        </div>

                        <div
                          className="flex shrink-0 gap-2"
                          role="radiogroup"
                          aria-label={def.labelEn}
                        >
                          <button
                            type="button"
                            onClick={() => form.setValue(`redFlags.${idx}.positive`, false)}
                            aria-pressed={!currentAnswer}
                            className={`cursor-pointer rounded border px-3 py-1 text-xs font-bold ${
                              !currentAnswer
                                ? 'border-[#203B2B] bg-[#203B2B] text-[#FAF6EC]'
                                : 'border-[#AA8950]/60 bg-[#FAF6EC] text-[#211F1B]'
                            }`}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            onClick={() => form.setValue(`redFlags.${idx}.positive`, true)}
                            aria-pressed={currentAnswer}
                            className={`cursor-pointer rounded border px-3 py-1 text-xs font-bold ${
                              currentAnswer
                                ? 'border-[#A94C36] bg-[#A94C36] text-[#FAF6EC]'
                                : 'border-[#AA8950]/60 bg-[#FAF6EC] text-[#211F1B]'
                            }`}
                          >
                            Yes
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 6. Non-Medical Clearance Acknowledgment */}
              <div className="border-t border-[#AA8950]/30 pt-4">
                <label className="flex items-start gap-2.5 text-xs text-[#211F1B]">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-[#203B2B]"
                    {...form.register('nonMedicalClearanceAcknowledged')}
                  />
                  <span>
                    <strong>Acknowledgment:</strong> I understand this app is an educational
                    wellness prototype, and completing this questionnaire is <strong>not</strong>{' '}
                    medical clearance.
                  </span>
                </label>
                {form.formState.errors.nonMedicalClearanceAcknowledged && (
                  <p role="alert" className="mt-1 text-xs text-[#A94C36]">
                    {form.formState.errors.nonMedicalClearanceAcknowledged.message}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  variant="outline"
                  surface="light"
                  onClick={() => void handleSaveDraft()}
                  loading={savingDraft}
                  leftIcon={Save}
                >
                  Save Draft
                </Button>
                <Button type="submit" loading={submitting} leftIcon={ClipboardCheck}>
                  Submit Intake &amp; Evaluate Safety Gate
                </Button>
              </div>
            </form>
          )}

          {/* Authoritative Safety Gate Outcome Card */}
          <div
            data-testid="safety-gate-outcome"
            aria-live="polite"
            className="rounded-xl border-2 border-[#211F1B] bg-[#14231B] p-6 text-[#FAF6EC] shadow-[5px_6px_0_#AA8950]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display inline-flex items-center gap-2 text-xl font-bold">
                {displayedEvaluation.eligibleForPlanning ? (
                  <CheckCircle2 className="h-5 w-5 text-[#8fb474]" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-[#F4C8D2]" aria-hidden="true" />
                )}
                <span>
                  {displayedEvaluation.eligibleForPlanning
                    ? 'Safety Gate: Eligible for Gentle Planning'
                    : 'Safety Gate: Automated Planning Paused'}
                </span>
              </h2>
              <Badge variant={displayedEvaluation.eligibleForPlanning ? 'moss' : 'vermilion'}>
                {displayedEvaluation.gateStatus}
              </Badge>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#FAF6EC]">
              {language === 'ta'
                ? displayedEvaluation.escalationMessageTa
                : displayedEvaluation.escalationMessageEn}
            </p>

            {displayedEvaluation.reasons.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-[#F4C8D2]">
                {displayedEvaluation.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}

            <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#C9D2C4]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#AA8950]" aria-hidden="true" />
              <span>{displayedEvaluation.disclaimer}</span>
            </p>

            {displayedEvaluation.eligibleForPlanning && intakeStatusLabel === 'submitted' && (
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  to="/plan"
                  className="inline-flex items-center rounded-md border border-[#AA8950] bg-[#F1E8D2] px-4 py-2 text-xs font-bold text-[#211F1B] transition hover:bg-[#FAF6EC]"
                >
                  Open 15–20 Min Session Planner
                </Link>
                <Link
                  to="/poses"
                  className="inline-flex items-center rounded-md border border-[#AA8950]/50 px-4 py-2 text-xs font-semibold text-[#FAF6EC] transition hover:bg-[#192D21]"
                >
                  Browse Pose Library
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
