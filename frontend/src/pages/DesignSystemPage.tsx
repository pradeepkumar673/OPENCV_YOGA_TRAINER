import { useState } from 'react';
import { Activity, Flower2, HeartPulse, ShieldCheck } from 'lucide-react';
import { DESIGN_TOKENS } from '../theme/tokens';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';
import {
  Alert,
  Badge,
  Button,
  CardSkeleton,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  PasswordInput,
  PoseCard,
  SearchInput,
  Select,
  Tabs,
  Tooltip,
  useToast,
  WellnessStatPanel,
} from '../components/ui';

export function DesignSystemPage({
  language,
  onToggleLanguage,
}: {
  language: UiLanguage;
  onToggleLanguage: () => void;
}) {
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [conditionFilter, setConditionFilter] = useState('lower_back');
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="blossom">Yoga Sanctuary Design Codex</Badge>
          <h1 className="font-display mt-3 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
            Design Tokens &amp; Accessible UI Components
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#C9D2C4]">
            Harmonized Dark Forest, Aged Parchment, Antique Gold, and Blossom Pink tokens adapted
            from the reference UI system for condition-aware yoga wellness.
          </p>

          {/* Palette Grid */}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DESIGN_TOKENS.colors.map((color) => (
              <div
                key={color.token}
                className="rounded-xl border border-[#AA8950]/40 bg-[#14231B] p-4"
              >
                <div
                  className="h-12 w-full rounded-md border border-[#FAF6EC]/20"
                  style={{ backgroundColor: color.hex }}
                />
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-[#FAF6EC]">
                    {color.name}
                  </span>
                  <span className="font-numeric text-xs text-[#AA8950]">{color.hex}</span>
                </div>
                <p className="font-numeric mt-1 text-[11px] text-[#E9A6B7]">{color.token}</p>
                <p className="mt-1 text-xs text-[#C9D2C4]">{color.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          {/* Interactive Controls */}
          <div className="parchment-card rounded-xl p-6">
            <h2 className="font-display text-xl font-bold text-[#14231B]">
              Buttons, Dialog, Toast &amp; Form Controls
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button onClick={() => showToast('Sanctuary cue saved.', 'success')}>
                Trigger Toast
              </Button>
              <Button variant="secondary" surface="light" onClick={() => setDialogOpen(true)}>
                Open Safety Dialog
              </Button>
              <Button variant="outline" surface="light">
                Outline Light
              </Button>
              <Button variant="destructive">Stop Session</Button>
              <Tooltip content="Posture guidance uses browser-local landmarks only.">
                <Button variant="text" surface="light">
                  Hover or Focus Tooltip
                </Button>
              </Tooltip>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <SearchInput
                label="Filter Poses"
                surface="light"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClear={() => setSearchTerm('')}
                placeholder="Search Sanskrit or Tamil name…"
              />
              <Select
                label="Condition Focus"
                surface="light"
                value={conditionFilter}
                onChange={setConditionFilter}
                options={[
                  { value: 'lower_back', label: 'Lower-Back Stiffness' },
                  { value: 'knee', label: 'Knee Comfort' },
                  { value: 'stress', label: 'Stress & Breath' },
                ]}
              />
              <PasswordInput label="Account Passphrase" surface="light" placeholder="••••••••" />
            </div>
          </div>

          {/* Keyboard-Accessible Tabs */}
          <div className="rounded-xl border border-[#AA8950]/45 bg-[#14231B] p-6 text-[#FAF6EC]">
            <Tabs
              tabs={[
                {
                  id: 'overview',
                  label: 'Stats & Alerts',
                  tamilLabel: 'நலம்',
                  content: (
                    <div className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-3">
                        <WellnessStatPanel
                          label="Practice Consistency"
                          value="4 Days"
                          subtext="Sample preview metric"
                          icon={Flower2}
                          tone="blossom"
                        />
                        <WellnessStatPanel
                          label="Target Session Window"
                          value="15–20 min"
                          subtext="Warm-up, main & cool-down"
                          icon={HeartPulse}
                          tone="gold"
                        />
                        <WellnessStatPanel
                          label="Safety Gate"
                          value="Active"
                          subtext="Deterministic red-flag block"
                          icon={ShieldCheck}
                          tone="forest"
                        />
                      </div>
                      <Alert variant="warning" title="Clinician Clearance Notice">
                        Pregnancy and post-surgery workflows require explicit clearance before
                        session planning unlocks.
                      </Alert>
                    </div>
                  ),
                },
                {
                  id: 'states',
                  label: 'Loading, Empty & Error States',
                  tamilLabel: 'நிலைகள்',
                  content: (
                    <div className="grid gap-4 md:grid-cols-3">
                      <CardSkeleton />
                      <EmptyState
                        title="No Saved Sessions Yet"
                        description="Complete an intake check to build your first gentle 15-minute routine."
                      />
                      <ErrorState
                        title="Camera Permission Declined"
                        message="Audio and visual instruction mode remains available without camera access."
                      />
                    </div>
                  ),
                },
                {
                  id: 'pose',
                  label: 'Pose Card',
                  tamilLabel: 'ஆசனம்',
                  content: (
                    <div className="max-w-md">
                      <PoseCard
                        sanskritName="Setu Bandha Sarvangasana"
                        commonNameEn="Low Supported Bridge"
                        commonNameTa="சேது பந்தாசனம்"
                        difficulty="moderate"
                        durationSeconds={60}
                        cameraView="side"
                        primaryMuscle="Gluteus Maximus"
                        provenanceLabel="Demo Seed"
                        suitabilityNote="Keep lift low and comfortable; pelvic-tilt easier variant included."
                        surface="dark"
                        actions={
                          <span className="inline-flex items-center gap-1 text-xs text-[#E9A6B7]">
                            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Estimated pose-depth indicator</span>
                          </span>
                        }
                      />
                    </div>
                  ),
                },
              ]}
            />
          </div>
        </div>
      </section>

      <Dialog
        open={dialogOpen}
        heading="Wellness Practice Safety Reminder"
        description="Step 03 Sanctuary Modal Pattern"
        confirmLabel="I Understand"
        onConfirm={() => showToast('Safety reminder acknowledged.', 'info')}
        onClose={() => setDialogOpen(false)}
      >
        <p>
          Move only within a calm, pain-free range. Stop immediately if you experience sharp pain,
          tingling, dizziness, or shortness of breath.
        </p>
      </Dialog>
    </PageShell>
  );
}
