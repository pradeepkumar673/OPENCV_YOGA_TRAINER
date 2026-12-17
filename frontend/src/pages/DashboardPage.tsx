import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Clock,
  Flame,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Table2,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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
import { PageShell } from '../components/layout/PageShell';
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
  const markSessionExpired = useAuthStore((s) => s.markSessionExpired);

  const [range, setRange] = useState<DashboardRange>('30d');
  const [loading, setLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [painViewMode, setPainViewMode] = useState<'chart' | 'table'>('chart');
  const [formViewMode, setFormViewMode] = useState<'chart' | 'table'>('chart');

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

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

  return (
    <PageShell language={language} onToggleLanguage={onToggleLanguage}>
      <section className="forest-surface border-b border-[#AA8950]/25 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#AA8950] bg-[#14231B] text-[#E9A6B7]">
                  <Activity className="h-5 w-5" aria-hidden="true" />
                </span>
                <Badge variant="gold">Authenticated Progress Analytics</Badge>
                {analytics && <Badge variant="stone">Timezone: {analytics.timezoneUsed}</Badge>}
              </div>
              <h1 className="font-display mt-4 text-3xl font-bold text-[#FAF6EC] sm:text-4xl">
                Wellness Progress Dashboard
              </h1>
              <p className="font-tamil mt-1 text-sm font-semibold text-[#E9A6B7]">
                முன்னேற்றப் பலகை &bull; பயிற்சி பகுப்பாய்வு
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C9D2C4]">
                Consistency streaks, user-entered pain logs, descriptive form quality, and camera
                tracking coverage computed strictly from your persisted sessions.
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[170px]">
                <Select
                  label="Date Range Filter"
                  surface="dark"
                  value={range}
                  onChange={handleRangeChange}
                  options={[
                    { value: '7d', label: 'Last 7 Days' },
                    { value: '30d', label: 'Last 30 Days' },
                    { value: '90d', label: 'Last 90 Days' },
                    { value: 'all', label: 'All Recorded History' },
                  ]}
                />
              </div>
              <Button
                variant="outline"
                surface="dark"
                size="sm"
                onClick={() => {
                  setLoading(true);
                  void loadSummary(range);
                }}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="parchment-surface py-12">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-72 w-full" />
              <Skeleton className="h-72 w-full" />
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
              surface="light"
              title="Sign In to View Personal Progress"
              description="Dashboard metrics load from authenticated session and pain log records."
            />
          ) : (
            <>
              {/* Overview KPI Grid */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_4px_0_rgba(170,137,80,0.35)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                    Completed Sessions
                  </span>
                  <p className="font-numeric mt-2 text-3xl font-bold text-[#14231B]">
                    {overview.completedSessionsCount}
                  </p>
                  <p className="mt-1 text-xs text-[#5A5244]">
                    Out of {overview.totalSessionsCount} recorded session(s) in range (
                    {overview.safetyStoppedSessionCount} safety stopped).
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_4px_0_rgba(170,137,80,0.35)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                    Weekly Consistency
                  </span>
                  <p className="font-numeric mt-2 text-3xl font-bold text-[#14231B]">
                    {overview.weeklyConsistencyPct}%
                  </p>
                  <p className="mt-1 text-xs text-[#5A5244]">
                    {overview.activeDaysLast7} / 7 trailing days active.{' '}
                    {analytics.definitions.weeklyConsistency}
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_4px_0_rgba(170,137,80,0.35)]">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                    <Flame className="h-4 w-4 text-[#9D4029]" aria-hidden="true" />
                    Current / Best Streak
                  </span>
                  <p className="font-numeric mt-2 text-3xl font-bold text-[#14231B]">
                    {overview.currentStreakDays} / {overview.longestStreakDays} days
                  </p>
                  <p className="mt-1 text-xs text-[#5A5244]">
                    Completed sessions only; deduplicates same-day sessions in your timezone.
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_4px_0_rgba(170,137,80,0.35)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                    Average Valid-Form Score
                  </span>
                  <p className="font-numeric mt-2 text-3xl font-bold text-[#14231B]">
                    {overview.averageValidFormScore !== null
                      ? `${overview.averageValidFormScore}%`
                      : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-[#5A5244]">
                    Sample count: n = {overview.formScoreSampleCount}.{' '}
                    {analytics.definitions.averageValidFormScore}
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_4px_0_rgba(170,137,80,0.35)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                    Average Tracking Coverage
                  </span>
                  <p className="font-numeric mt-2 text-3xl font-bold text-[#14231B]">
                    {overview.averageTrackingCoveragePct !== null
                      ? `${overview.averageTrackingCoveragePct}%`
                      : 'N/A'}
                  </p>
                  <p className="mt-1 text-xs text-[#5A5244]">
                    Sample count: n = {overview.coverageSampleCount}.{' '}
                    {analytics.definitions.averageTrackingCoverage}
                  </p>
                </div>

                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[3px_4px_0_rgba(170,137,80,0.35)]">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5A5244]">
                    <Clock className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                    Total Practice Time
                  </span>
                  <p className="font-numeric mt-2 text-3xl font-bold text-[#14231B]">
                    {formatDuration(overview.totalValidHoldSeconds)}
                  </p>
                  <p className="mt-1 text-xs text-[#5A5244]">
                    Valid hold time out of {formatDuration(overview.totalPracticeWallClockSeconds)}{' '}
                    wall-clock practice in range.
                  </p>
                </div>
              </div>

              {/* Condition, Goal Context & Plan Gate Status */}
              {context && (
                <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.42)]">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-[#14231B]">
                          Health Context, Plan Status &amp; Privacy
                        </h2>
                        <Badge
                          surface="light"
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
                      <p className="mt-1 text-xs text-[#5A5244]">
                        Primary Goal: <strong>{context.primaryGoal ?? 'Not set yet'}</strong> &bull;
                        Baseline Intake Pain:{' '}
                        <strong>
                          {context.currentPainRating !== null
                            ? `${context.currentPainRating}/10`
                            : 'N/A'}
                        </strong>
                        {context.selectedConditions.length > 0 && (
                          <>
                            {' '}
                            &bull; Active Focus:{' '}
                            <strong>{context.selectedConditions.join(', ')}</strong>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Link to="/assessment">
                        <Button variant="outline" surface="light" size="sm">
                          Edit Health Intake
                        </Button>
                      </Link>
                      <Link to="/onboarding">
                        <Button variant="outline" surface="light" size="sm">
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
                        <div className="space-y-1 text-xs">
                          <p>
                            {context.latestPlan?.blockedReason ||
                              context.safetyGateReasons[0] ||
                              'Planning is paused pending clinician guidance or completed intake clearance.'}
                          </p>
                        </div>
                      </Alert>
                    </div>
                  )}

                  {context.latestPlan && context.latestPlan.status !== 'blocked' && (
                    <p className="mt-3 text-xs text-[#211F1B]">
                      Latest Active Plan: <strong>{context.latestPlan.title}</strong> (
                      {context.latestPlan.actualDurationMin} min, v
                      {context.latestPlan.plannerVersion}).
                    </p>
                  )}

                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#5A5244]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#294C36]" aria-hidden="true" />
                    Privacy Reminder: Analytics and trends are computed strictly from your own
                    account records; no cross-user data is shared, and trends do not imply diagnosis
                    or recovery.
                  </p>
                </div>
              )}

              {/* Charts Section */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Pain Trend Chart */}
                <section
                  aria-label="User-Entered Pain Trend"
                  className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.38)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#14231B]">
                        Self-Reported Pain Trend (0–10)
                      </h2>
                      <p className="text-[11px] text-[#5A5244]">
                        {analytics.definitions.painTrend}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      surface="light"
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
                        surface="light"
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
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#AA8950"
                            strokeOpacity={0.35}
                          />
                          <XAxis dataKey="dateKey" tick={{ fontSize: 11, fill: '#211F1B' }} />
                          <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#211F1B' }} />
                          <RechartsTooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Line
                            type="monotone"
                            dataKey="prePainRating"
                            name="Pre-Session (0–10)"
                            stroke="#A94C36"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                            connectNulls={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="postPainRating"
                            name="Post-Session (0–10)"
                            stroke="#203B2B"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                            connectNulls={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="checkInPainRating"
                            name="Daily Check-In (0–10)"
                            stroke="#AA8950"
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
                          <tr className="border-b border-[#AA8950]/50 text-[#5A5244]">
                            <th className="py-2 pr-3">Date ({analytics.timezoneUsed})</th>
                            <th className="py-2 pr-3">Pre-Session</th>
                            <th className="py-2 pr-3">Post-Session</th>
                            <th className="py-2">Check-In</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.painTrend.map((pt) => (
                            <tr key={pt.dateKey} className="border-b border-[#AA8950]/20">
                              <td className="py-2 pr-3 font-medium">{pt.dateKey}</td>
                              <td className="py-2 pr-3">
                                {pt.prePainRating !== null
                                  ? `${pt.prePainRating}/10 (n=${pt.preSampleCount})`
                                  : '—'}
                              </td>
                              <td className="py-2 pr-3">
                                {pt.postPainRating !== null
                                  ? `${pt.postPainRating}/10 (n=${pt.postSampleCount})`
                                  : '—'}
                              </td>
                              <td className="py-2">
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

                {/* Form & Coverage Trend Chart */}
                <section
                  aria-label="Form Score and Coverage Trend"
                  className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-5 text-[#211F1B] shadow-[4px_5px_0_rgba(170,137,80,0.38)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-[#294C36]" aria-hidden="true" />
                        <h2 className="font-display text-lg font-bold text-[#14231B]">
                          Form Consistency &amp; Coverage Trend
                        </h2>
                      </div>
                      <p className="text-[11px] text-[#5A5244]">
                        {analytics.definitions.formTrendMissingData} (n ={' '}
                        {overview.formScoreSampleCount} form samples)
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      surface="light"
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
                        surface="light"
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
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#AA8950"
                            strokeOpacity={0.35}
                          />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#211F1B' }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#211F1B' }} />
                          <RechartsTooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Line
                            type="monotone"
                            dataKey="overallFormScore"
                            name="Form Consistency (%)"
                            stroke="#203B2B"
                            strokeWidth={2}
                            dot={{ r: 4 }}
                            connectNulls={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="trackingCoveragePct"
                            name="Tracking Coverage (%)"
                            stroke="#AA8950"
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
                          <tr className="border-b border-[#AA8950]/50 text-[#5A5244]">
                            <th className="py-2 pr-3">Session Date</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2 pr-3">Form %</th>
                            <th className="py-2 pr-3">Coverage %</th>
                            <th className="py-2">Valid Hold</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.formTrend.map((pt) => (
                            <tr key={pt.sessionId} className="border-b border-[#AA8950]/20">
                              <td className="py-2 pr-3 font-medium">{pt.label}</td>
                              <td className="py-2 pr-3">{pt.status}</td>
                              <td className="py-2 pr-3">
                                {pt.overallFormScore !== null
                                  ? `${pt.overallFormScore}%`
                                  : 'Missing'}
                              </td>
                              <td className="py-2 pr-3">
                                {pt.trackingCoveragePct !== null
                                  ? `${pt.trackingCoveragePct}%`
                                  : 'Missing'}
                              </td>
                              <td className="py-2">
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

              {/* Recent Activity */}
              <div className="rounded-xl border-2 border-[#211F1B] bg-[#FAF6EC] p-6 text-[#211F1B] shadow-[4px_6px_0_rgba(170,137,80,0.42)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-bold text-[#14231B]">
                    Recent Session Activity
                  </h2>
                  <Link to="/history">
                    <Button variant="outline" surface="light" size="sm">
                      Open Full History &amp; Filters
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>

                {analytics.recentActivity.length === 0 ? (
                  <p className="mt-3 text-xs text-[#5A5244]">
                    No recent sessions in this date range yet.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#AA8950]/30">
                    {analytics.recentActivity.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              surface="light"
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
                            <span className="font-semibold text-[#14231B]">
                              {new Date(item.startedAt).toLocaleString()}
                            </span>
                            {item.safetyEventCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[#9D4029]">
                                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.safetyEventCount} safety event(s)
                              </span>
                            )}
                          </div>
                          <p className="text-[#5A5244]">
                            Valid hold: {item.totalValidHoldSeconds}s / Wall clock:{' '}
                            {item.totalWallClockSeconds}s &bull; Poses: {item.completedPoseCount}/
                            {item.plannedPoseCount} &bull; Form:{' '}
                            {item.overallFormScore !== null ? `${item.overallFormScore}%` : 'N/A'}
                          </p>
                        </div>

                        <Link to={`/history/${item.id}`}>
                          <Button variant="outline" surface="light" size="sm">
                            View Detail
                          </Button>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}
