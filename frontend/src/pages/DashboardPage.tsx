import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, ShieldAlert, ShieldCheck, Table2 } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardRange } from '@yoga/shared';
import { fetchDashboardSummaryApi, type DashboardSummaryResponse } from '../api/sessions';
import { WorkspaceShell } from '../components/layout/WorkspaceShell';
import { Alert, Badge, Button, EmptyState, ErrorState, Select, Skeleton } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';
import type { UiLanguage } from '../theme/yogaCopy';

interface DashboardPageProps {
  language: UiLanguage;
  onToggleLanguage: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function DashboardPage({ language, onToggleLanguage }: DashboardPageProps) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const authUser = useAuthStore((s) => s.user);
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [range, setRange] = useState<DashboardRange>('30d');
  const [loading, setLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [painViewMode, setPainViewMode] = useState<'chart' | 'table'>('chart');
  const [formViewMode, setFormViewMode] = useState<'chart' | 'table'>('chart');

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const displayName = authUser?.displayName || authUser?.email?.split('@')[0] || 'Maya';

  const loadSummary = useCallback(
    async (targetRange: DashboardRange) => {
      if (!accessToken) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetchDashboardSummaryApi(
          { range: targetRange, timezone },
          accessToken,
          markSessionExpired
        );
        setSummary(res);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
      } finally {
        setLoading(false);
      }
    },
    [accessToken, markSessionExpired, timezone]
  );

  useEffect(() => {
    let active = true;
    if (!accessToken) return undefined;

    fetchDashboardSummaryApi({ range, timezone }, accessToken, markSessionExpired)
      .then((res) => {
        if (!active) return;
        setSummary(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [accessToken, markSessionExpired, range, timezone]);

  function handleRangeChange(next: string) {
    const valid = (['7d', '30d', '90d', 'all'].includes(next) ? next : '30d') as DashboardRange;
    setLoading(true);
    setRange(valid);
  }

  const analytics = summary?.analytics ?? null;
  const overview = analytics?.overview ?? null;
  const context = summary?.context ?? null;

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <WorkspaceShell
      title={`Welcome back, ${displayName}`}
      subtitle={`${todayFormatted}${analytics ? ` • Timezone: ${analytics.timezoneUsed}` : ''}`}
      language={language}
      onToggleLanguage={onToggleLanguage}
      headerActions={
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="min-w-[155px]">
            <Select
              aria-label="Date Range Filter"
              value={range}
              onChange={handleRangeChange}
              options={[
                { value: '7d', label: 'Last 7 Days' },
                { value: '30d', label: 'Last 30 Days' },
                { value: '90d', label: 'Last 90 Days' },
                { value: 'all', label: 'All History' },
              ]}
            />
          </div>
          <Button
            variant="outline"
            size="md"
            onClick={() => {
              setLoading(true);
              void loadSummary(range);
            }}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : error ? (
        <ErrorState
          title="Dashboard Analytics Unavailable"
          message={error}
          onRetry={() => {
            setLoading(true);
            void loadSummary(range);
          }}
        />
      ) : !analytics || !overview ? (
        <EmptyState
          title="Sign In to View Personal Progress"
          description="Dashboard metrics load from authenticated session and pain log records."
        />
      ) : (
        <>
          {/* Primary Focus Session Hero Card (Deep Forest with Subtle Branch) */}
          <section className="relative overflow-hidden rounded-xl border border-[#B9A16A]/35 bg-[#10271D] p-6 text-[#FAF7EF] md:flex md:items-center md:justify-between md:p-8">
            <div className="relative z-10 max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#B9A16A]/35 bg-[#183629] px-3 py-0.5 text-[11px] font-medium tracking-wider text-[#B9A16A] uppercase">
                <span className="h-2 w-2 rounded-full bg-[#8A9C79]" aria-hidden="true" />
                <span>
                  {context?.latestPlan && context.latestPlan.status !== 'blocked'
                    ? "TODAY'S RECOMMENDED SESSION"
                    : 'CLINICAL THERAPY WORKSPACE'}
                </span>
              </div>
              <h2 className="font-editorial text-3xl font-semibold sm:text-4xl">
                {context?.latestPlan && context.latestPlan.status !== 'blocked'
                  ? context.latestPlan.title
                  : 'Guided Yoga Therapy & Posture Tracking'}
              </h2>
              <p className="text-sm text-[#FAF7EF]/80">
                {context?.latestPlan && context.latestPlan.status !== 'blocked'
                  ? `${context.latestPlan.actualDurationMin} min • Planner v${context.latestPlan.plannerVersion} • Real-time 33-landmark posture guidance.`
                  : 'Review your safety intake, customize your 15–20 minute routine, or start a live guided camera session.'}
              </p>
            </div>
            <Link
              to="/session"
              className="relative z-10 mt-4 inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-[#B9A16A] px-6 py-3 text-xs font-semibold tracking-wider text-[#10271D] uppercase transition hover:bg-[#cbb37c] md:mt-0"
            >
              <span>Start Today&apos;s Session</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>

          {/* 4-Column KPI Row (Warm Ivory Cards) */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#242923]/70 uppercase">
                Completed Sessions
              </p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {overview.completedSessionsCount}
              </p>
              <p className="mt-1 text-xs text-[#556348]">
                {overview.totalSessionsCount} total • {overview.safetyStoppedSessionCount} safety
                stopped
              </p>
            </article>

            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#242923]/70 uppercase">
                Average Form Score
              </p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {overview.averageValidFormScore !== null
                  ? `${overview.averageValidFormScore}%`
                  : 'N/A'}
              </p>
              <p className="mt-1 text-xs text-[#242923]/70">
                n = {overview.formScoreSampleCount} form samples •{' '}
                {overview.averageTrackingCoveragePct !== null
                  ? `${overview.averageTrackingCoveragePct}% coverage`
                  : 'No coverage'}
              </p>
            </article>

            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#242923]/70 uppercase">
                Practice Time
              </p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {formatDuration(overview.totalValidHoldSeconds)}
              </p>
              <p className="mt-1 text-xs text-[#242923]/70">
                Out of {formatDuration(overview.totalPracticeWallClockSeconds)} wall-clock
              </p>
            </article>

            <article className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-5">
              <p className="text-[11px] font-semibold tracking-wider text-[#242923]/70 uppercase">
                Practice Streak
              </p>
              <p className="font-mono mt-1.5 text-2xl font-semibold text-[#10271D] tabular-nums">
                {overview.currentStreakDays} / {overview.longestStreakDays}d
              </p>
              <p className="mt-1 text-xs text-[#242923]/70">
                {overview.weeklyConsistencyPct}% weekly ({overview.activeDaysLast7}/7 days)
              </p>
            </article>
          </section>

          {/* Health Context & Safety Gate Banner */}
          {context && (
            <section className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-title text-lg font-semibold text-[#10271D]">
                      Health Context &amp; Safety Gate
                    </h2>
                    <Badge
                      variant={
                        context.safetyGateStatus.startsWith('blocked')
                          ? 'vermilion'
                          : context.safetyGateStatus === 'eligible_with_precautions'
                            ? 'gold'
                            : 'moss'
                      }
                    >
                      Gate: {context.safetyGateStatus}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#242923]/75">
                    Primary Goal:{' '}
                    <strong className="text-[#10271D]">
                      {context.primaryGoal ?? 'Not set yet'}
                    </strong>{' '}
                    • Baseline Intake Pain:{' '}
                    <strong className="font-mono text-[#10271D]">
                      {context.currentPainRating !== null
                        ? `${context.currentPainRating}/10`
                        : 'N/A'}
                    </strong>
                    {context.selectedConditions.length > 0 && (
                      <>
                        {' '}
                        • Active Focus:{' '}
                        <strong className="text-[#10271D]">
                          {context.selectedConditions.join(', ')}
                        </strong>
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link to="/assessment">
                    <Button variant="outline" size="sm">
                      Edit Health Intake
                    </Button>
                  </Link>
                  <Link to="/onboarding">
                    <Button variant="outline" size="sm">
                      Edit Goal &amp; Consent
                    </Button>
                  </Link>
                  <Link to="/plan">
                    <Button variant="primary" size="sm">
                      Session Planner
                    </Button>
                  </Link>
                </div>
              </div>

              {(context.safetyGateStatus.startsWith('blocked') ||
                context.latestPlan?.status === 'blocked') && (
                <div className="mt-4">
                  <Alert variant="warning" title="Automated Plan Generation Paused">
                    <p>
                      {context.latestPlan?.blockedReason ||
                        context.safetyGateReasons[0] ||
                        'Planning is paused pending clinician guidance or completed intake clearance.'}
                    </p>
                  </Alert>
                </div>
              )}

              <p className="mt-4 flex items-center gap-1.5 text-xs text-[#242923]/75">
                <ShieldCheck className="h-4 w-4 text-[#183629]" aria-hidden="true" />
                <span>
                  Privacy Reminder: Analytics and trends are computed strictly from your own account
                  records; no cross-user data is shared, and trends do not imply diagnosis.
                </span>
              </p>
            </section>
          )}

          {/* Charts Grid: Pain Trend & Form Consistency */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Pain Trend */}
            <section
              aria-label="User-Entered Pain Trend"
              className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                    Self-Reported Pain Trend (0–10)
                  </h2>
                  <p className="text-xs text-[#242923]/75">{analytics.definitions.painTrend}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPainViewMode((m) => (m === 'chart' ? 'table' : 'chart'))}
                >
                  <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {painViewMode === 'chart' ? 'View Table' : 'View Chart'}
                </Button>
              </div>

              {analytics.painTrend.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No User Pain Entries in Selected Range"
                    description="Record a pre/post check-in on /session or add a check-in on /history to view self-reported pain ratings."
                  />
                </div>
              ) : painViewMode === 'chart' ? (
                <div
                  className="mt-4 h-[260px] w-full"
                  role="region"
                  aria-label="Pain trend line chart"
                >
                  <ResponsiveContainer width="100%" height={260} minWidth={240} minHeight={200}>
                    <LineChart
                      data={analytics.painTrend}
                      margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE5DE" />
                      <XAxis dataKey="dateKey" tick={{ fontSize: 11, fill: '#58605B' }} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#58605B' }} />
                      <RechartsTooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        type="monotone"
                        dataKey="prePainRating"
                        name="Pre-Session (0–10)"
                        stroke="#D96B65"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        connectNulls={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="postPainRating"
                        name="Post-Session (0–10)"
                        stroke="#315C47"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        connectNulls={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="checkInPainRating"
                        name="Daily Check-In (0–10)"
                        stroke="#E9B45B"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        connectNulls={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#242923]/12 text-[#242923]/75">
                        <th className="py-2 pr-3">Date ({analytics.timezoneUsed})</th>
                        <th className="py-2 pr-3">Pre-Session</th>
                        <th className="py-2 pr-3">Post-Session</th>
                        <th className="py-2">Check-In</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.painTrend.map((pt) => (
                        <tr key={pt.dateKey} className="border-b border-[#242923]/12/60">
                          <td className="py-2 pr-3 font-medium">{pt.dateKey}</td>
                          <td className="font-mono py-2 pr-3">
                            {pt.prePainRating !== null
                              ? `${pt.prePainRating}/10 (n=${pt.preSampleCount})`
                              : '—'}
                          </td>
                          <td className="font-mono py-2 pr-3">
                            {pt.postPainRating !== null
                              ? `${pt.postPainRating}/10 (n=${pt.postSampleCount})`
                              : '—'}
                          </td>
                          <td className="font-mono py-2">
                            {pt.checkInPainRating !== null
                              ? `${pt.checkInPainRating}/10 (n=${pt.checkInSampleCount})`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Form & Coverage Trend */}
            <section
              aria-label="Form Score and Coverage Trend"
              className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                    Form Consistency &amp; Coverage Trend
                  </h2>
                  <p className="text-xs text-[#242923]/75">
                    {analytics.definitions.formTrendMissingData} (n ={' '}
                    {overview.formScoreSampleCount} samples)
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFormViewMode((m) => (m === 'chart' ? 'table' : 'chart'))}
                >
                  <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {formViewMode === 'chart' ? 'View Table' : 'View Chart'}
                </Button>
              </div>

              {analytics.formTrend.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No Sessions Recorded in Range"
                    description="Start a guided practice session on /session to visualize alignment consistency and camera visibility trends."
                  />
                </div>
              ) : formViewMode === 'chart' ? (
                <div
                  className="mt-4 h-[260px] w-full"
                  role="region"
                  aria-label="Form and coverage line chart"
                >
                  <ResponsiveContainer width="100%" height={260} minWidth={240} minHeight={200}>
                    <LineChart
                      data={analytics.formTrend}
                      margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#DCE5DE" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#58605B' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#58605B' }} />
                      <RechartsTooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        type="monotone"
                        dataKey="overallFormScore"
                        name="Form Consistency (%)"
                        stroke="#315C47"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        connectNulls={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="trackingCoveragePct"
                        name="Tracking Coverage (%)"
                        stroke="#779B83"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        connectNulls={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#242923]/12 text-[#242923]/75">
                        <th className="py-2 pr-3">Session Date</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Form %</th>
                        <th className="py-2 pr-3">Coverage %</th>
                        <th className="py-2">Valid Hold</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.formTrend.map((pt) => (
                        <tr key={pt.sessionId} className="border-b border-[#242923]/12/60">
                          <td className="py-2 pr-3 font-medium">{pt.label}</td>
                          <td className="py-2 pr-3">{pt.status}</td>
                          <td className="font-mono py-2 pr-3">
                            {pt.overallFormScore !== null ? `${pt.overallFormScore}%` : 'Missing'}
                          </td>
                          <td className="font-mono py-2 pr-3">
                            {pt.trackingCoveragePct !== null
                              ? `${pt.trackingCoveragePct}%`
                              : 'Missing'}
                          </td>
                          <td className="font-mono py-2">
                            {pt.validHoldSeconds}s / {pt.wallClockSeconds}s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Bottom Split: Recent Sessions + Safety Reminder */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-[#242923]/12 bg-[#FAF7EF] p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-editorial text-2xl font-semibold text-[#10271D]">
                  Recent Sessions
                </h2>
                <Link to="/history" className="text-xs font-medium text-[#183629] hover:underline">
                  View all history →
                </Link>
              </div>

              {analytics.recentActivity.length === 0 ? (
                <p className="mt-4 text-xs text-[#242923]/75">
                  No recent sessions in this date range yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#DCE5DE]">
                  {analytics.recentActivity.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              item.status === 'completed'
                                ? 'moss'
                                : item.status === 'stopped_safety'
                                  ? 'vermilion'
                                  : 'stone'
                            }
                          >
                            {item.status}
                          </Badge>
                          <span className="font-medium text-[#10271D]">
                            {new Date(item.startedAt).toLocaleString()}
                          </span>
                          {item.safetyEventCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[#6E2A22]">
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                              {item.safetyEventCount} safety event(s)
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[#242923]/75">
                          Valid hold: {item.totalValidHoldSeconds}s / Wall clock:{' '}
                          {item.totalWallClockSeconds}s • Poses: {item.completedPoseCount}/
                          {item.plannedPoseCount} • Form:{' '}
                          {item.overallFormScore !== null ? `${item.overallFormScore}%` : 'N/A'}
                        </p>
                      </div>

                      <Link to={`/history/${item.id}`}>
                        <Button variant="outline" size="sm">
                          View Detail
                        </Button>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="flex flex-col justify-between gap-4 rounded-xl border border-[#B9A16A] bg-[#F7EEDB] p-6 lg:col-span-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 text-[#4C3B16]">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    health_and_safety
                  </span>
                  <h2 className="font-editorial text-2xl font-semibold">Safety Reminder</h2>
                </div>
                <p className="text-sm leading-relaxed text-[#4C3B16]">
                  Move slowly and stay within pain-free range. Stop any exercise immediately if you
                  notice sharp pain, numbness, or dizziness.
                </p>
              </div>
              <Link
                to="/health-profile"
                className="text-sm font-medium text-[#4C3B16] underline hover:no-underline"
              >
                Update health profile →
              </Link>
            </section>
          </div>
        </>
      )}
    </WorkspaceShell>
  );
}
