import type { ReactNode } from 'react';
import {
  Activity,
  CalendarClock,
  Camera,
  FileText,
  Flower2,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { type UiLanguage } from '../theme/yogaCopy';
import { PageShell } from '../components/layout/PageShell';
import { Alert, Badge, EmptyState, PoseCard, WellnessStatPanel } from '../components/ui';

interface RouteFrameProps {
  badge: string;
  title: string;
  tamilTitle: string;
  description: string;
  icon: LucideIcon;
  language: UiLanguage;
  onToggleLanguage: () => void;
  children: ReactNode;
}

function SanctuaryRouteFrame({
  badge,
  title,
  tamilTitle,
  description,
  icon: Icon,
  language,
  onToggleLanguage,
  children,
}: RouteFrameProps) {
  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <Badge variant="gold">{badge}</Badge>
          </div>
          <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
            {title}
          </h1>
          <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">{tamilTitle}</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">{description}</p>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">{children}</div>
      </section>
    </PageShell>
  );
}

interface RouteProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function SessionPage(props: RouteProps) {
  return (
    <SanctuaryRouteFrame
      {...props}
      badge="Steps 06–09 Target • Live Coaching"
      title="Guided Yoga Session & Posture Sanctuary"
      tamilTitle="நேரலை தோரணை வழிகாட்டுதல்"
      description="Upcoming live camera MediaPipe 33-landmark overlay, smoothed joint-angle traffic-light cues, Tamil/English voice, and front/back muscle map."
      icon={Camera}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <WellnessStatPanel
          label="Pose Estimation"
          value="33 Landmarks"
          subtext="Local browser MediaPipe (Step 06)"
          icon={Camera}
        />
        <WellnessStatPanel
          label="Spoken Coaching"
          value="EN / தமிழ்"
          subtext="One calm correction at a time (Step 08)"
          icon={Flower2}
          tone="blossom"
        />
        <WellnessStatPanel
          label="Muscle Map"
          value="Depth Proxy"
          subtext="Visual cue only, never EMG (Step 09)"
          icon={Activity}
          tone="forest"
        />
      </div>
    </SanctuaryRouteFrame>
  );
}

export function PoseLibraryPage(props: RouteProps) {
  return (
    <SanctuaryRouteFrame
      {...props}
      badge="Step 05 Target • Catalog"
      title="Yoga Pose Library & Easier Variants"
      tamilTitle="யோகா ஆசனத் தொகுப்பு"
      description="Browse structured poses with target angles, required camera views, condition suitability tags, and provenance status."
      icon={Flower2}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <PoseCard
          sanskritName="Tadasana"
          commonNameEn="Mountain Pose (Supported)"
          commonNameTa="தாடாசனம்"
          difficulty="gentle"
          durationSeconds={60}
          cameraView="front"
          primaryMuscle="Quadriceps & Deep Core"
          provenanceLabel="Demo Seed"
          suitabilityNote="Chair-supported variant included for knee comfort."
          surface="light"
        />
        <PoseCard
          sanskritName="Marjaryasana-Bitilasana"
          commonNameEn="Gentle Cat-Cow Mobility"
          commonNameTa="பூனை-பசு இயக்கம்"
          difficulty="gentle"
          durationSeconds={75}
          cameraView="side"
          primaryMuscle="Spinal Extensors"
          provenanceLabel="Demo Seed"
          suitabilityNote="Seated variant available to avoid kneeling pressure."
          surface="light"
        />
      </div>
    </SanctuaryRouteFrame>
  );
}

export function DashboardPage(props: RouteProps) {
  return (
    <SanctuaryRouteFrame
      {...props}
      badge="Step 11 Target • Analytics"
      title="Wellness Progress Dashboard"
      tamilTitle="முன்னேற்றப் பலகை"
      description="Consistency streaks, pain trend, form quality summary, and conservative progression history powered by persisted sessions."
      icon={Activity}
    >
      <EmptyState
        surface="light"
        title="Live Analytics Activate in Step 11"
        description="Real persisted streaks, pain trends, and Recharts visualizations will appear here once session logging is connected."
      />
    </SanctuaryRouteFrame>
  );
}

export function HistoryPage(props: RouteProps) {
  return (
    <SanctuaryRouteFrame
      {...props}
      badge="Step 10 Target • Logs"
      title="Session History & Pain Logs"
      tamilTitle="பயிற்சி மற்றும் வலி பதிவுகள்"
      description="Chronological record of completed sessions, pre/post pain ratings, and any safety-stop events."
      icon={CalendarClock}
    >
      <EmptyState
        surface="light"
        title="No Recorded Sessions Yet"
        description="Session history and conservative next-session adjustments will populate after Step 10."
      />
    </SanctuaryRouteFrame>
  );
}

export function SettingsPage(props: RouteProps) {
  return (
    <SanctuaryRouteFrame
      {...props}
      badge="Steps 04 & 13 Target • Controls"
      title="Preferences, Voice & Privacy Controls"
      tamilTitle="அமைப்புகள் மற்றும் தனியுரிமை"
      description="Manage Tamil/English voice settings, reduced motion, consent revocation, JSON data export, and account deletion."
      icon={Settings}
    >
      <Alert variant="success" title="Local-First Vision Privacy">
        Raw camera video is never uploaded or stored by default. Export and full account deletion
        endpoints complete in Step 13.
      </Alert>
    </SanctuaryRouteFrame>
  );
}

export function ReportPage(props: RouteProps) {
  return (
    <SanctuaryRouteFrame
      {...props}
      badge="Step 12 Target • Clinical Handoff"
      title="Physiotherapist-Ready Wellness Report"
      tamilTitle="பிசியோதெரபி நல செயல்பாட்டு அறிக்கை"
      description="Generates a one-page non-diagnostic PDF summary of completed sessions, pain ratings, and safety interruptions."
      icon={FileText}
    >
      <Alert variant="info" title="Non-Diagnostic Summary">
        Generated PDF reports are explicitly stamped as non-diagnostic wellness activity summaries
        to support discussion with a qualified physiotherapist or physician.
      </Alert>
      <div className="flex items-center gap-2 text-xs text-[#5A5244]">
        <ShieldCheck className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
        <span>Stored privately in Supabase Storage with short-lived signed URLs.</span>
      </div>
    </SanctuaryRouteFrame>
  );
}
