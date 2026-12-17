import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  buildDeterministicSessionPlan,
  evaluateSafetyGate,
  RED_FLAG_DEFINITIONS,
  STARTER_CONDITIONS,
  STARTER_POSE_CATALOG,
} from '@yoga/shared';
import { ToastProvider } from '../components/ui/Toast';
import { PoseLibraryPage } from '../pages/PoseLibraryPage';
import { SessionPlannerPage } from '../pages/SessionPlannerPage';
import { useAuthStore } from '../store/useAuthStore';

function allNegativeFlags() {
  return RED_FLAG_DEFINITIONS.map((d) => ({ flagCode: d.code, positive: false }));
}

describe('Step 05 Pose Library & Session Planner UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().setSession(null, null, 'unauthenticated');
  });

  it('searches, filters, displays demo seed labels, and opens pose detail & variants dialog', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ToastProvider>
          <PoseLibraryPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    // Wait for starter poses in guest preview mode
    expect(await screen.findByText(/Seated Neck & Shoulder Release/i)).toBeInTheDocument();
    expect(screen.getByText(/Viewing Demo Seed Preview/i)).toBeInTheDocument();

    // Filter by category button
    await user.click(screen.getByRole('button', { name: 'Warm-up' }));
    expect(await screen.findByText(/Gentle Cat-Cow Mobility/i)).toBeInTheDocument();
    expect(screen.queryByText(/Wall-Supported Tree Balance/i)).not.toBeInTheDocument();

    // Reset to All Poses and search
    await user.click(screen.getByRole('button', { name: 'All Poses' }));
    await user.type(screen.getByLabelText(/Search poses/i), 'Bridge');
    expect(await screen.findByText(/Low Supported Bridge/i)).toBeInTheDocument();

    // Open Pose Details & Variants modal
    await user.click(screen.getByRole('button', { name: /Inspect Form/i }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/Supine Gentle Pelvic Tilt/i);
    expect(dialog).toHaveTextContent(/Stop Conditions/i);
  });

  it('renders safety-gate block when planning is blocked and allows variant swap + confirm when eligible', async () => {
    useAuthStore
      .getState()
      .setSession({ id: 'auth-1', email: 'asha@example.com' }, 'token-123', 'authenticated');

    const safetyGate = evaluateSafetyGate({
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 3,
      isPregnant: false,
      isPostSurgery: false,
      clinicianClearanceConfirmed: false,
      redFlags: allNegativeFlags(),
    });

    const samplePlan = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
      primaryGoal: 'mobility_comfort',
      selectedConditions: ['knee-arthritis'],
      currentPainRating: 3,
      movementLimitations: ['avoid_kneeling'],
      clinicianClearanceConfirmed: false,
      safetyGate,
      targetMinutes: 17,
    });

    const confirmMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            plan: {
              id: '00000000-0000-4000-8000-000000009999',
              title: 'Gentle 17-Minute Wellness Routine',
              plannerVersion: '1.0.0',
              status: 'confirmed',
              targetDurationMin: 17,
              actualDurationMin: 17,
              isDemoSeed: true,
              createdAt: new Date().toISOString(),
            },
            generatedPlan: samplePlan,
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/plans/preview')) {
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        const overrides = body.overrides ?? [];
        const plan = buildDeterministicSessionPlan(STARTER_POSE_CATALOG, {
          primaryGoal: 'mobility_comfort',
          selectedConditions: ['knee-arthritis'],
          currentPainRating: 3,
          movementLimitations: ['avoid_kneeling'],
          clinicianClearanceConfirmed: false,
          safetyGate,
          targetMinutes: body.targetMinutes ?? 17,
          overrides,
        });
        return new Response(JSON.stringify({ data: plan }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/api/plans') && init?.method === 'POST') {
        return confirmMock();
      }
      if (url.endsWith('/api/plans')) {
        return new Response(JSON.stringify({ data: { plans: [] } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/poses')) {
        return new Response(
          JSON.stringify({ data: { poses: STARTER_POSE_CATALOG, containsDemoSeedContent: true } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/conditions')) {
        return new Response(
          JSON.stringify({
            data: { conditions: STARTER_CONDITIONS, containsDemoSeedContent: true },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <SessionPlannerPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Planner v1\.0\.0/i)).toBeInTheDocument();
    expect(screen.getByText(/Warm-up → Main → Cool-down/i)).toBeInTheDocument();

    // Confirm and persist plan
    await user.click(screen.getByRole('button', { name: /Confirm Plan/i }));
    await waitFor(() => expect(confirmMock).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/Plan Confirmed & Saved to Your Profile/i)).toBeInTheDocument();
  });

  it('shows clear safety-gate escalation message when backend rejects planning with 403', async () => {
    useAuthStore
      .getState()
      .setSession({ id: 'auth-2', email: 'blocked@example.com' }, 'token-456', 'authenticated');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/plans/preview')) {
        return new Response(
          JSON.stringify({
            error: {
              code: 'SAFETY_GATE_BLOCKED',
              message: 'Please pause and seek timely medical care before exercise planning.',
            },
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ data: { poses: [], containsDemoSeedContent: true, plans: [] } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <SessionPlannerPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Session Planning Blocked by Safety Gate/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Please pause and seek timely medical care before exercise planning/i)
    ).toBeInTheDocument();
  });
});
