import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import { HistoryPage } from '../pages/HistoryPage';
import { useAuthStore } from '../store/useAuthStore';

function createCanvasCtxMock(): CanvasRenderingContext2D {
  return {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    arc: vi.fn(),
    lineCap: 'round',
    lineJoin: 'round',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
  } as unknown as CanvasRenderingContext2D;
}

describe('Step 10 Post-Session Check-In & Session History UI', () => {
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

  it('requires explicit confirmation before persisting post-session pain ratings on /session', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());

    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'test@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test-token',
    });

    const recordedCalls: Array<{ url: string; method: string; body?: unknown }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        recordedCalls.push({ url, method, body });

        if (url.endsWith('/api/sessions') && method === 'POST') {
          return new Response(
            JSON.stringify({
              data: {
                session: {
                  id: '90000000-0000-4000-8000-000000000001',
                  userId: 'u1',
                  sessionPlanId: null,
                  status: 'in_progress',
                  ruleVersion: '1.0.0',
                  timezone: 'UTC',
                  startedAt: new Date().toISOString(),
                  endedAt: null,
                  plannedPoseCount: 4,
                  completedPoseCount: 0,
                  totalWallClockSeconds: 0,
                  totalValidHoldSeconds: 0,
                  trackingCoveragePct: null,
                  overallFormScore: null,
                  postWorseningSymptoms: false,
                  notes: null,
                  sessionPoses: [],
                  painLogs: [],
                  safetyEvents: [],
                },
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (
          url.includes('/api/sessions/90000000-0000-4000-8000-000000000001') &&
          method === 'PATCH'
        ) {
          return new Response(
            JSON.stringify({
              data: {
                session: {
                  id: '90000000-0000-4000-8000-000000000001',
                  userId: 'u1',
                  sessionPlanId: null,
                  status: body.status,
                  ruleVersion: '1.0.0',
                  timezone: 'UTC',
                  startedAt: new Date().toISOString(),
                  endedAt: new Date().toISOString(),
                  plannedPoseCount: 4,
                  completedPoseCount: 0,
                  totalWallClockSeconds: 12,
                  totalValidHoldSeconds: 6,
                  trackingCoveragePct: 80,
                  overallFormScore: 84,
                  postWorseningSymptoms: Boolean(body.postWorseningSymptoms),
                  notes: body.notes ?? null,
                  sessionPoses: [],
                  painLogs: [],
                  safetyEvents: [],
                },
                postPainLog: body.postPainCheckConfirmed
                  ? {
                      id: 'p1',
                      userId: 'u1',
                      sessionId: '90000000-0000-4000-8000-000000000001',
                      timing: 'post_session',
                      painRating: body.postPainRating,
                      bodyArea: null,
                      notes: body.postPainNotes ?? null,
                      isDemoSeed: false,
                      loggedAt: new Date().toISOString(),
                    }
                  : null,
                progressState: null,
                streak: {
                  timezoneUsed: 'UTC',
                  currentStreakDays: 2,
                  longestStreakDays: 3,
                  uniqueCompletedDays: 2,
                  totalCompletedSessions: 2,
                },
                progressionDecision: {
                  ruleVersion: '1.0.0',
                  action: 'hold_steady',
                  recommendedDifficultyTier: 'gentle',
                  progressionLockedBySafety: false,
                  reason: 'Maintaining steady gentle tier after check-in.',
                  blockReasons: [],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        return new Response(JSON.stringify({ data: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Start Guided Session/i }));
    await user.click(screen.getByRole('button', { name: /^End Session$/i }));
    await user.click(screen.getByRole('button', { name: /Confirm End Session/i }));

    expect(
      await screen.findByRole('heading', { name: /Post-Session Pain & Recovery Check-In/i })
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Post-Session Pain Rating/i), '4');
    await user.type(screen.getByLabelText(/Optional Reflection Notes/i), 'Felt gentle stretch');
    await user.click(screen.getByRole('button', { name: /Confirm & Save Check-In/i }));

    await waitFor(() => {
      expect(screen.getByText(/Confirmed & Saved/i)).toBeInTheDocument();
    });

    const patchCall = recordedCalls.find((c) => c.method === 'PATCH');
    expect(patchCall?.body).toMatchObject({
      postPainCheckConfirmed: true,
      postPainRating: 4,
      postPainNotes: 'Felt gentle stretch',
    });
  });

  it('renders HistoryPage sessions, pain logs edit/delete controls, and progression difficulty adjustment', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'test@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test-token',
    });

    const painRows = [
      {
        id: '70000000-0000-4000-8000-000000000001',
        userId: 'u1',
        sessionId: '80000000-0000-4000-8000-000000000001',
        timing: 'post_session',
        painRating: 3,
        bodyArea: 'lower_back',
        notes: 'Steady post-session comfort',
        isDemoSeed: false,
        loggedAt: '2026-12-17T10:00:00.000Z',
      },
    ];

    const sessions = [
      {
        id: '80000000-0000-4000-8000-000000000001',
        userId: 'u1',
        sessionPlanId: null,
        status: 'completed',
        ruleVersion: '1.0.0',
        timezone: 'Asia/Kolkata',
        startedAt: '2026-12-17T09:40:00.000Z',
        endedAt: '2026-12-17T09:58:00.000Z',
        plannedPoseCount: 2,
        completedPoseCount: 2,
        totalWallClockSeconds: 1080,
        totalValidHoldSeconds: 820,
        trackingCoveragePct: 89,
        overallFormScore: 86,
        postWorseningSymptoms: false,
        notes: 'Morning routine',
        sessionPoses: [
          {
            id: 'sp1',
            poseId: 'p1',
            variantId: null,
            sequenceOrder: 1,
            phase: 'warmup',
            plannedSeconds: 60,
            actualSeconds: 60,
            validHoldSeconds: 52,
            status: 'completed',
            pose: { slug: 'cat-cow', commonNameEn: 'Cat-Cow', commonNameTa: 'பூனை-மாடு' },
            variant: null,
          },
        ],
        painLogs: painRows,
        safetyEvents: [],
      },
    ];

    let progressState = {
      userId: 'u1',
      currentStreakDays: 2,
      longestStreakDays: 4,
      totalCompletedSessions: 3,
      lastSessionAt: '2026-12-17T09:58:00.000Z',
      currentDifficultyTier: 'gentle',
      progressionLockedBySafety: false,
      lastAdjustmentReason: 'Maintaining gentle tier cleanly.',
    };

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;

        const pathname = new URL(url, 'http://localhost').pathname;

        if (pathname === '/api/sessions' && method === 'GET') {
          return new Response(JSON.stringify({ data: { sessions, progressState } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.endsWith('/api/pain-logs') && method === 'GET') {
          return new Response(JSON.stringify({ data: painRows }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('/api/pain-logs/') && method === 'PATCH') {
          painRows[0] = {
            ...painRows[0]!,
            painRating: body.painRating,
            notes: body.notes ?? null,
          };
          return new Response(JSON.stringify({ data: painRows[0] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (url.includes('/api/pain-logs/') && method === 'DELETE') {
          painRows.length = 0;
          return new Response(null, { status: 204 });
        }
        if (url.endsWith('/api/progress/preference') && method === 'PATCH') {
          progressState = {
            ...progressState,
            currentDifficultyTier: 'restorative',
            lastAdjustmentReason:
              'User opted to reduce target difficulty tier (gentle -> restorative).',
          };
          return new Response(JSON.stringify({ data: { progressState } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(null, { status: 404 });
      })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <HistoryPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Completed & Logged Sessions \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/820s/i)).toBeInTheDocument();
    expect(screen.getByText(/2 day\(s\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Tier: gentle/i)).toBeInTheDocument();

    // Reduce difficulty interactively
    await user.click(screen.getByRole('button', { name: /Reduce Difficulty Safely/i }));
    expect(await screen.findByText(/Tier: restorative/i)).toBeInTheDocument();

    // Edit pain log inline
    await user.click(screen.getByRole('button', { name: /Edit pain log/i }));
    await user.clear(screen.getByLabelText(/Rating \(0–10\)/i));
    await user.type(screen.getByLabelText(/Rating \(0–10\)/i), '1');
    await user.click(screen.getByRole('button', { name: /^Save$/i }));
    await waitFor(() => {
      expect(screen.getByText('1/10')).toBeInTheDocument();
    });

    // Delete pain log cleanly
    await user.click(screen.getByRole('button', { name: /Delete pain log/i }));
    expect(
      await screen.findByText(/No self-reported pain check-ins recorded yet/i)
    ).toBeInTheDocument();
  });
});
