import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import { SettingsPage } from '../pages/SettingsPage';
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

describe('Step 13 Privacy Center, Camera Sign-Out Stop & Offline Recovery', () => {
  const originalMediaDevices = navigator.mediaDevices;

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: originalMediaDevices,
    });
    window.sessionStorage.clear();
    useAuthStore.setState({
      status: 'unauthenticated',
      user: null,
      accessToken: null,
      error: null,
      notice: null,
    });
  });

  it('renders SettingsPage Privacy Center with consent review/revoke, export, and permanent deletion confirmation', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'a@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test',
    });

    Object.defineProperty(navigator, 'permissions', {
      configurable: true,
      value: {
        query: vi.fn(async () => ({ state: 'granted' })),
      },
    });

    let exportCalled = false;
    let deleteCalled = false;
    let consentUpdatedTo: boolean | null = null;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;

        if (url.endsWith('/api/privacy/summary')) {
          return new Response(
            JSON.stringify({
              data: {
                profile: {
                  id: 'u1',
                  displayName: 'Arjun',
                  preferredLanguage: 'en',
                  reducedMotion: false,
                  highContrast: false,
                  createdAt: '2026-12-01T00:00:00.000Z',
                  retentionExpiresAt: null,
                },
                consents: [
                  {
                    id: 'c1',
                    consentType: 'camera',
                    consentVersion: '1.0.0',
                    granted: true,
                    grantedAt: '2026-12-01T00:00:00.000Z',
                    revokedAt: null,
                    updatedAt: '2026-12-01T00:00:00.000Z',
                  },
                ],
                counts: { sessions: 2, painLogs: 4, reports: 1 },
                retentionPolicy: {
                  rawCameraVideo: 'Never stored or uploaded.',
                  defaultRetentionSummary: 'Soft-deleted immediately upon request.',
                  privateReportSignedUrlExpirySeconds: 120,
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.endsWith('/api/me/consent') && method === 'PUT') {
          consentUpdatedTo = Boolean(body.granted);
          return new Response(
            JSON.stringify({
              data: {
                id: 'c1',
                consentType: body.consentType,
                consentVersion: body.consentVersion,
                granted: body.granted,
                grantedAt: body.granted ? new Date().toISOString() : null,
                revokedAt: body.granted ? null : new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }

        if (url.endsWith('/api/privacy/export')) {
          exportCalled = true;
          return new Response(JSON.stringify({ data: { exportedAt: '2026-12-18' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        if (url.endsWith('/api/privacy/account') && method === 'DELETE') {
          deleteCalled = true;
          return new Response(null, { status: 204 });
        }

        return new Response(null, { status: 404 });
      })
    );

    const createObjSpy = vi.fn(() => 'blob:mock-export');
    const revokeObjSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjSpy });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjSpy });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <SettingsPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Camera Permission: granted/i)).toBeInTheDocument();
    expect(screen.getByText(/Current stored items:/i)).toBeInTheDocument();

    // Revoke camera consent
    await user.click(screen.getByRole('button', { name: /Revoke Consent/i }));
    await waitFor(() => expect(consentUpdatedTo).toBe(false));

    // Export JSON data
    await user.click(screen.getByRole('button', { name: /Export Personal Data \(JSON\)/i }));
    await waitFor(() => expect(exportCalled).toBe(true));

    // Delete account requires dialog confirmation
    await user.click(screen.getByRole('button', { name: /Delete Account & Data/i }));
    expect(
      screen.getByRole('heading', { name: /Permanently Delete Account/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm Permanent Deletion/i }));
    await waitFor(() => expect(deleteCalled).toBe(true));
  });

  it('preserves unsynced session locally on API network failure and recovers on Retry Server Sync', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());

    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'a@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test',
    });

    let failSave = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';
        if (url.endsWith('/api/sessions') && method === 'POST') {
          return new Response(
            JSON.stringify({
              data: {
                session: {
                  id: '90000000-0000-4000-8000-000000000001',
                  status: 'in_progress',
                  sessionPoses: [],
                  painLogs: [],
                  safetyEvents: [],
                },
              },
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.includes('/api/sessions/') && method === 'PATCH') {
          if (failSave) {
            throw new TypeError('Failed to fetch');
          }
          return new Response(
            JSON.stringify({
              data: {
                session: { id: '90000000-0000-4000-8000-000000000001', status: 'abandoned' },
                postPainLog: { id: 'p1', painRating: 3 },
                progressState: null,
                streak: {
                  timezoneUsed: 'UTC',
                  currentStreakDays: 0,
                  longestStreakDays: 0,
                  uniqueCompletedDays: 0,
                  totalCompletedSessions: 0,
                },
                progressionDecision: {
                  ruleVersion: '1.0.0',
                  action: 'hold_steady',
                  recommendedDifficultyTier: 'gentle',
                  progressionLockedBySafety: false,
                  reason: 'Recovered cleanly.',
                  blockReasons: [],
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(null, { status: 404 });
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
    await user.click(screen.getByRole('button', { name: /Confirm & Save Check-In/i }));

    // Network drops -> local unsynced banner appears instead of dropping session silently
    expect(
      await screen.findByText(/Locally Saved Session \(Unsynced with Server\)/i)
    ).toBeInTheDocument();

    // Restore connectivity & retry sync -> clears unsynced draft cleanly
    failSave = false;
    await user.click(screen.getByRole('button', { name: /Retry Server Sync/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Locally Saved Session/i)).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Post-Session Check-In Summary/i)).toBeInTheDocument();
  });

  it('stops active camera tracks immediately when the user signs out', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());

    const stopTrackSpy = vi.fn();
    const fakeTrack = { stop: stopTrackSpy, addEventListener: vi.fn() };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [fakeTrack],
          getVideoTracks: () => [fakeTrack],
        })),
        enumerateDevices: vi.fn(async () => []),
      },
    });

    useAuthStore.setState({
      status: 'authenticated',
      user: { id: 'u1', email: 'a@example.com', displayName: 'Arjun' },
      accessToken: 'jwt-test',
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage
            landmarkerFactory={async () => ({
              detectVideoFrame: () => [],
              close: vi.fn(),
            })}
          />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Start Local Camera/i }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Stop Camera/i })).toBeInTheDocument()
    );

    act(() => {
      useAuthStore.getState().setSession(null, null, 'unauthenticated');
    });

    await waitFor(() => expect(stopTrackSpy).toHaveBeenCalled());
  });
});
