import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { DashboardPage } from '../pages/DashboardPage';
import { HistoryPage } from '../pages/HistoryPage';
import { SessionDetailPage } from '../pages/SessionDetailPage';
import { useAuthStore } from '../store/useAuthStore';

describe('Step 11 Dashboard Analytics, Responsive Tables & Session Detail', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      status: 'unauthenticated',
      user: null,
      accessToken: null,
      error: null,
      notice: null,
    });
  });

  it('renders empty state honestly on DashboardPage without fabricated values', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'a@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              data: {
                analytics: {
                  range: '30d',
                  timezoneUsed: 'UTC',
                  overview: {
                    completedSessionsCount: 0,
                    totalSessionsCount: 0,
                    activeDaysLast7: 0,
                    weeklyConsistencyPct: 0,
                    currentStreakDays: 0,
                    longestStreakDays: 0,
                    averageValidFormScore: null,
                    formScoreSampleCount: 0,
                    averageTrackingCoveragePct: null,
                    coverageSampleCount: 0,
                    totalValidHoldSeconds: 0,
                    totalPracticeWallClockSeconds: 0,
                    safetyEventCount: 0,
                    safetyStoppedSessionCount: 0,
                  },
                  painTrend: [],
                  formTrend: [],
                  recentActivity: [],
                  definitions: {
                    weeklyConsistency: 'Trailing 7 days definition.',
                    averageValidFormScore: 'Mean alignment score.',
                    averageTrackingCoverage: 'Mean camera visibility.',
                    painTrend: 'Self-reported ratings only.',
                    formTrendMissingData: 'Null gaps remain disconnected.',
                  },
                },
                progressState: null,
                context: {
                  primaryGoal: 'Neck release',
                  selectedConditions: ['neck_upper_back_stiffness'],
                  currentPainRating: 5,
                  isPregnant: true,
                  isPostSurgery: false,
                  clinicianClearanceConfirmed: false,
                  safetyGateStatus: 'blocked_clinician_clearance',
                  safetyGateReasons: [
                    'Clinician confirmation required before prenatal plan generation.',
                  ],
                  intakeSubmittedAt: '2026-12-17T08:00:00.000Z',
                  latestPlan: null,
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
      )
    );

    render(
      <MemoryRouter>
        <ToastProvider>
          <DashboardPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/No User Pain Entries in Selected Range/i)).toBeInTheDocument();
    expect(screen.getByText(/No Sessions Recorded in Range/i)).toBeInTheDocument();
    expect(screen.getAllByText('N/A').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Automated Plan Generation Paused/i)).toBeInTheDocument();
    expect(screen.getByText(/Clinician confirmation required/i)).toBeInTheDocument();
  });

  it('switches date range filters, toggles screen-reader data tables, and filters History + Detail', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'a@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test',
    });

    const requestedUrls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        requestedUrls.push(url);

        if (url.includes('/api/progress/summary')) {
          return new Response(
            JSON.stringify({
              data: {
                analytics: {
                  range: url.includes('range=7d') ? '7d' : '30d',
                  timezoneUsed: 'Asia/Kolkata',
                  overview: {
                    completedSessionsCount: 1,
                    totalSessionsCount: 1,
                    activeDaysLast7: 1,
                    weeklyConsistencyPct: 14.3,
                    currentStreakDays: 1,
                    longestStreakDays: 1,
                    averageValidFormScore: 85,
                    formScoreSampleCount: 1,
                    averageTrackingCoveragePct: 91,
                    coverageSampleCount: 1,
                    totalValidHoldSeconds: 420,
                    totalPracticeWallClockSeconds: 480,
                    safetyEventCount: 0,
                    safetyStoppedSessionCount: 0,
                  },
                  painTrend: [
                    {
                      dateKey: '2026-12-17',
                      prePainRating: 4,
                      postPainRating: 3,
                      checkInPainRating: null,
                      preSampleCount: 1,
                      postSampleCount: 1,
                      checkInSampleCount: 0,
                      totalEntries: 2,
                    },
                  ],
                  formTrend: [
                    {
                      sessionId: '88000000-0000-4000-8000-000000000001',
                      dateKey: '2026-12-17',
                      label: '2026-12-17',
                      startedAt: '2026-12-17T09:00:00.000Z',
                      status: 'completed',
                      overallFormScore: 85,
                      trackingCoveragePct: 91,
                      validHoldSeconds: 420,
                      wallClockSeconds: 480,
                      hadSafetyInterruption: false,
                    },
                  ],
                  recentActivity: [
                    {
                      id: '88000000-0000-4000-8000-000000000001',
                      status: 'completed',
                      startedAt: '2026-12-17T09:00:00.000Z',
                      totalValidHoldSeconds: 420,
                      totalWallClockSeconds: 480,
                      trackingCoveragePct: 91,
                      overallFormScore: 85,
                      completedPoseCount: 4,
                      plannedPoseCount: 4,
                      safetyEventCount: 0,
                    },
                  ],
                  definitions: {
                    weeklyConsistency: 'Trailing 7 days.',
                    averageValidFormScore: 'Mean form score.',
                    averageTrackingCoverage: 'Mean coverage.',
                    painTrend: 'Self-reported only.',
                    formTrendMissingData: 'Missing stays null.',
                  },
                },
                progressState: null,
                context: {
                  primaryGoal: 'Mobility',
                  selectedConditions: ['chronic_lower_back_stiffness'],
                  currentPainRating: 4,
                  isPregnant: false,
                  isPostSurgery: false,
                  clinicianClearanceConfirmed: true,
                  safetyGateStatus: 'eligible_with_precautions',
                  safetyGateReasons: [],
                  intakeSubmittedAt: '2026-12-17T08:00:00.000Z',
                  latestPlan: {
                    id: 'plan-1',
                    title: 'Gentle Morning Routine',
                    status: 'ready',
                    plannerVersion: '1.0.0',
                    targetDurationMin: 15,
                    actualDurationMin: 15,
                    blockedReason: null,
                    createdAt: '2026-12-17T08:15:00.000Z',
                  },
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.includes('/api/sessions/88000000-0000-4000-8000-000000000001')) {
          return new Response(
            JSON.stringify({
              data: {
                session: {
                  id: '88000000-0000-4000-8000-000000000001',
                  userId: 'u1',
                  sessionPlanId: 'plan-1',
                  status: 'completed',
                  ruleVersion: '1.0.0',
                  timezone: 'Asia/Kolkata',
                  startedAt: '2026-12-17T09:00:00.000Z',
                  endedAt: '2026-12-17T09:08:00.000Z',
                  plannedPoseCount: 1,
                  completedPoseCount: 1,
                  totalWallClockSeconds: 480,
                  totalValidHoldSeconds: 420,
                  trackingCoveragePct: 91,
                  overallFormScore: 85,
                  postWorseningSymptoms: false,
                  notes: 'Comfortable session',
                  sessionPoses: [
                    {
                      id: 'sp1',
                      poseId: 'p1',
                      variantId: 'v1',
                      sequenceOrder: 1,
                      phase: 'warmup',
                      plannedSeconds: 60,
                      actualSeconds: 65,
                      validHoldSeconds: 58,
                      status: 'completed',
                      pose: { slug: 'cat-cow', commonNameEn: 'Cat-Cow', commonNameTa: 'பூனை-மாடு' },
                      variant: { slug: 'seated-cat-cow', titleEn: 'Seated Cat-Cow' },
                      performanceMetrics: [
                        {
                          id: 'm1',
                          greenPercent: 85,
                          amberPercent: 15,
                          redPercent: 0,
                          avgAngleDeg: 152,
                          estimatedDepthRatio: 0.78,
                          lowVisibilityRatio: 0.05,
                        },
                      ],
                    },
                  ],
                  painLogs: [],
                  safetyEvents: [],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.includes('/api/sessions')) {
          return new Response(
            JSON.stringify({
              data: {
                sessions: [
                  {
                    id: '88000000-0000-4000-8000-000000000001',
                    userId: 'u1',
                    sessionPlanId: 'plan-1',
                    sessionPlanTitle: 'Gentle Morning Routine',
                    status: 'completed',
                    ruleVersion: '1.0.0',
                    timezone: 'Asia/Kolkata',
                    startedAt: '2026-12-17T09:00:00.000Z',
                    endedAt: '2026-12-17T09:08:00.000Z',
                    plannedPoseCount: 4,
                    completedPoseCount: 4,
                    totalWallClockSeconds: 480,
                    totalValidHoldSeconds: 420,
                    trackingCoveragePct: 91,
                    overallFormScore: 85,
                    postWorseningSymptoms: false,
                    notes: null,
                    sessionPoses: [],
                    painLogs: [],
                    safetyEvents: [],
                  },
                ],
                progressState: null,
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        return new Response(JSON.stringify({ data: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ToastProvider>
          <Routes>
            <Route
              path="/dashboard"
              element={<DashboardPage language="en" onToggleLanguage={() => {}} />}
            />
            <Route
              path="/history"
              element={<HistoryPage language="en" onToggleLanguage={() => {}} />}
            />
            <Route
              path="/history/:id"
              element={<SessionDetailPage language="en" onToggleLanguage={() => {}} />}
            />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('85%')).toBeInTheDocument();
    expect(screen.getByText('91%')).toBeInTheDocument();
    expect(screen.getByText(/Gentle Morning Routine/i)).toBeInTheDocument();

    // Switch Date Range Filter to 7d
    await user.selectOptions(screen.getByLabelText(/Date Range Filter/i), '7d');
    await waitFor(() => {
      expect(requestedUrls.some((u) => u.includes('range=7d'))).toBe(true);
    });

    // Toggle Accessible Table View for Pain Trend and Form Trend
    const tableToggles = screen.getAllByRole('button', { name: /View Table/i });
    await user.click(tableToggles[0]!);
    expect(screen.getByText('4/10 (n=1)')).toBeInTheDocument();
    expect(screen.getByText('3/10 (n=1)')).toBeInTheDocument();

    await user.click(tableToggles[1]!);
    expect(screen.getByText('420s / 480s')).toBeInTheDocument();

    // Navigate via View Detail link into SessionDetailPage
    await user.click(screen.getByRole('button', { name: /View Detail/i }));
    expect(
      await screen.findByRole('heading', { name: /Session Performance Detail/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Cat-Cow')).toBeInTheDocument();
    expect(screen.getByText(/Variant: Seated Cat-Cow/i)).toBeInTheDocument();
    expect(screen.getByText(/Comfortable session/i)).toBeInTheDocument();
  });
});
