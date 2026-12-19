import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { type UiLanguage } from '../theme/yogaCopy';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { Alert, Badge, Button, Input, Select, Skeleton, useToast } from '../components/ui';

interface HealthProfileResponse {
  profile: {
    displayName: string;
    ageRange: string | null;
    preferredLanguage: 'en' | 'ta';
    units: 'metric' | 'imperial';
    reducedMotion: boolean;
    highContrast: boolean;
  } | null;
}

interface IntakeSummaryResponse {
  intake: {
    status: 'draft' | 'submitted';
    primaryGoal: string;
    selectedConditions: string[];
    currentPainRating: number;
    movementLimitations: string[];
    limitationNote?: string | null;
    updatedAt: string;
  } | null;
  safetyGate: {
    gateStatus: string;
    eligibleForPlanning: boolean;
  } | null;
}

export function HealthProfilePage({
  language,
  onToggleLanguage,
  onApplyLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
  onApplyLanguage: (lang: UiLanguage) => void;
}) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);
  const { showToast } = useToast();

  const [loading, setLoading] = useState(Boolean(accessToken));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [ageRange, setAgeRange] = useState('30-44');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'ta'>(language);
  const [intake, setIntake] = useState<IntakeSummaryResponse['intake']>(null);
  const [safetyGate, setSafetyGate] = useState<IntakeSummaryResponse['safetyGate']>(null);

  useEffect(() => {
    if (!accessToken) {
      return undefined;
    }

    let active = true;
    Promise.all([
      apiRequest<{ data: HealthProfileResponse }>('/api/me/onboarding', {
        accessToken,
        onUnauthorized: markSessionExpired,
      }),
      apiRequest<{ data: IntakeSummaryResponse }>('/api/intake/current', {
        accessToken,
        onUnauthorized: markSessionExpired,
      }),
    ])
      .then(([onb, intk]) => {
        if (!active) return;
        if (onb.data.profile) {
          setDisplayName(onb.data.profile.displayName);
          setAgeRange(onb.data.profile.ageRange || '30-44');
          setPreferredLanguage(onb.data.profile.preferredLanguage);
        }
        setIntake(intk.data.intake);
        setSafetyGate(intk.data.safetyGate);
      })
      .catch(() => {
        // Non-fatal; fallback empty view
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, markSessionExpired]);

  async function handleSaveChanges() {
    if (!accessToken) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await apiRequest('/api/me/onboarding', {
        method: 'PUT',
        body: {
          displayName: displayName.trim() || 'Participant',
          ageRange,
          preferredLanguage,
          units: 'metric',
          reducedMotion: false,
          highContrast: false,
          cameraConsentGranted: true,
          dataProcessingConsentGranted: true,
        },
        accessToken,
        onUnauthorized: markSessionExpired,
      });
      onApplyLanguage(preferredLanguage);
      setSavedNotice(true);
      showToast('Health profile preferences updated.', 'success');
    } catch {
      showToast('Unable to update profile right now.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <WorkspaceShell
      title="Health Profile"
      subtitle="Personal health metrics, goals, and safety screening"
      language={language}
      onToggleLanguage={onToggleLanguage}
      maxWidthClass="max-w-5xl"
      headerActions={
        <Button onClick={() => void handleSaveChanges()} loading={saving} leftIcon={CheckCircle2}>
          Save Changes
        </Button>
      }
    >
      {/* Plan Impact Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#E9B45B] bg-[#FBF1DE] p-4 text-sm text-[#5C4011]">
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>
          Changes to your reported health conditions, pain level, or safety screening responses may
          affect your recommended therapy plan.
        </p>
      </div>

      {savedNotice && (
        <Alert variant="success" title="Profile Updated">
          Health profile updated. Your therapy plan alignment thresholds have been refreshed.
        </Alert>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* Personal Information */}
          <section className="space-y-4 rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6">
            <h2 className="font-title text-base font-semibold text-[#202824]">
              Personal Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <Input
                  label="Display Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Maya Lin"
                />
              </div>
              <Select
                label="Age Range"
                value={ageRange}
                onChange={setAgeRange}
                options={[
                  { value: '18-29', label: '18–29' },
                  { value: '30-44', label: '30–44' },
                  { value: '45-59', label: '45–59' },
                  { value: '60-74', label: '60–74' },
                  { value: '75+', label: '75+' },
                ]}
              />
              <Select
                label="Preferred Language"
                value={preferredLanguage}
                onChange={(val) => setPreferredLanguage(val === 'ta' ? 'ta' : 'en')}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'ta', label: 'Tamil (தமிழ்)' },
                ]}
              />
            </div>
          </section>

          {/* Wellness Goals & Reported Conditions */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section className="space-y-3 rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6">
              <h2 className="font-title text-base font-semibold text-[#202824]">Wellness Goals</h2>
              <div className="flex flex-wrap gap-2">
                <Badge variant="forest">
                  {intake?.primaryGoal ? intake.primaryGoal.replace(/_/g, ' ') : 'Mobility Comfort'}
                </Badge>
                <Badge variant="stone">Gentle Pacing</Badge>
              </div>
              <Link
                to="/assessment"
                className="inline-block text-xs font-medium text-[#315C47] hover:underline"
              >
                Update wellness goals in assessment →
              </Link>
            </section>

            <section className="space-y-3 rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6">
              <h2 className="font-title text-base font-semibold text-[#202824]">
                Reported Health Conditions
              </h2>
              <p className="text-sm text-[#58605B]">
                {intake?.selectedConditions?.length
                  ? intake.selectedConditions.join(', ')
                  : 'No specific conditions selected'}
              </p>
              {intake?.updatedAt && (
                <p className="text-xs text-[#58605B]">
                  Last updated {new Date(intake.updatedAt).toLocaleDateString()}
                </p>
              )}
            </section>
          </div>

          {/* Pain History, Safety Screening & Exercise Restrictions */}
          <section className="space-y-4 rounded-xl border border-[#DCE5DE] bg-[#FFFFFF] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-base font-semibold text-[#202824]">
                Pain History &amp; Safety Screening
              </h2>
              <Link to="/assessment">
                <Button variant="outline" size="sm">
                  Re-run Safety Assessment
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-[#DCE5DE] bg-[#EFEFEB] p-4">
                <p className="text-xs font-medium text-[#58605B]">Baseline Pain Level</p>
                <p className="font-mono mt-1 text-lg font-semibold text-[#202824] tabular-nums">
                  {intake ? `${intake.currentPainRating} / 10` : '0 / 10'}
                </p>
              </div>
              <div className="rounded-lg border border-[#DCE5DE] bg-[#EFEFEB] p-4">
                <p className="text-xs font-medium text-[#58605B]">Safety Screening</p>
                <p
                  className={`mt-1 text-sm font-medium ${
                    safetyGate?.eligibleForPlanning === false ? 'text-[#63221F]' : 'text-[#234730]'
                  }`}
                >
                  {safetyGate?.eligibleForPlanning === false
                    ? 'Clinician review required'
                    : 'No red-flag symptoms'}
                </p>
              </div>
              <div className="rounded-lg border border-[#DCE5DE] bg-[#EFEFEB] p-4">
                <p className="text-xs font-medium text-[#58605B]">Exercise Restrictions</p>
                <p className="mt-1 text-sm text-[#202824]">
                  {intake?.movementLimitations?.length
                    ? intake.movementLimitations.map((l) => l.replace(/_/g, ' ')).join(', ')
                    : intake?.limitationNote || 'None reported'}
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </WorkspaceShell>
  );
}
