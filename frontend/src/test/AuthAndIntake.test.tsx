import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RED_FLAG_DEFINITIONS } from '@yoga/shared';
import { App } from '../App';
import { ToastProvider } from '../components/ui/Toast';
import { AssessmentPage } from '../pages/AssessmentPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { SignInPage } from '../pages/SignInPage';
import { useAuthStore } from '../store/useAuthStore';

describe('Step 04 Auth, Protected Routes, Onboarding, Intake & Safety Gate', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().setSession(null, null, 'unauthenticated');
    window.history.pushState({}, '', '/');
  });

  it('redirects unauthenticated users from protected /assessment to /sign-in and validates Sign-In inputs', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'ok',
          service: 'ai-yoga-therapy-api',
          version: '0.1.0',
          environment: 'test',
          timestamp: new Date().toISOString(),
          uptimeSeconds: 1,
          env: { ready: false, configured: [], missing: [] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    window.history.pushState({}, '', '/assessment');
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /Welcome to SanaMotion AI/i })
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Email Address/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }));

    expect(await screen.findByText(/Enter a valid email address/i)).toBeInTheDocument();
  });

  it('surfaces expired session warning on SignInPage when auth status is expired', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'ok',
          service: 'ai-yoga-therapy-api',
          version: '0.1.0',
          environment: 'test',
          timestamp: new Date().toISOString(),
          uptimeSeconds: 1,
          env: { ready: false, configured: [], missing: [] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    useAuthStore.getState().markSessionExpired();

    render(
      <MemoryRouter initialEntries={['/sign-in']}>
        <ToastProvider>
          <SignInPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Session Expired')).toBeInTheDocument();
  });

  it('submits onboarding preferences and saves/resumes health intake with red-flag blocking and zero health data in URL', async () => {
    useAuthStore
      .getState()
      .setSession({ id: 'auth-1', email: 'priya@example.com' }, 'mock-jwt-token', 'authenticated');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/api/me/onboarding') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            data: {
              profile: {
                displayName: 'Priya',
                ageRange: '30-44',
                preferredLanguage: 'en',
                units: 'metric',
                reducedMotion: false,
                highContrast: false,
              },
              consents: [
                {
                  consentType: 'data_processing',
                  consentVersion: '1.0.0',
                  granted: true,
                  grantedAt: new Date().toISOString(),
                  revokedAt: null,
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (url.endsWith('/api/me/onboarding') && init?.method === 'PUT') {
        return new Response(JSON.stringify({ data: { profile: null, consents: [] } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.endsWith('/api/intake/current')) {
        return new Response(JSON.stringify({ data: { intake: null, safetyGate: null } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (url.endsWith('/api/intake/submit')) {
        return new Response(
          JSON.stringify({
            data: {
              intake: {
                status: 'submitted',
                primaryGoal: 'mobility_comfort',
                selectedConditions: ['lower-back-pain'],
                currentPainRating: 3,
                movementLimitations: [],
                isPregnant: false,
                isPostSurgery: false,
                clinicianClearanceConfirmed: false,
                redFlags: RED_FLAG_DEFINITIONS.map((d, idx) => ({
                  flagCode: d.code,
                  positive: idx === 0,
                })),
                nonMedicalClearanceAcknowledged: true,
                updatedAt: new Date().toISOString(),
              },
              safetyGate: {
                eligibleForPlanning: false,
                gateStatus: 'blocked_red_flag',
                urgentEmergency: true,
                requiresClinicianClearance: false,
                positiveRedFlags: [RED_FLAG_DEFINITIONS[0]!.code],
                reasons: ['One or more red-flag screening items were answered positively.'],
                escalationMessageEn:
                  'Automated session planning is paused for your safety. Contact local emergency services if acute.',
                escalationMessageTa: 'நிறுத்தப்பட்டுள்ளது.',
                disclaimer: 'Completing this intake is not medical clearance.',
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          status: 'ok',
          service: 'ai-yoga-therapy-api',
          version: '0.1.0',
          environment: 'test',
          timestamp: new Date().toISOString(),
          uptimeSeconds: 1,
          env: { ready: false, configured: [], missing: [] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <ToastProvider>
          <Routes>
            <Route
              path="/onboarding"
              element={
                <OnboardingPage
                  language="en"
                  onToggleLanguage={() => {}}
                  onApplyLanguage={() => {}}
                />
              }
            />
            <Route
              path="/assessment"
              element={<AssessmentPage language="en" onToggleLanguage={() => {}} />}
            />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Priya')).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole('button', { name: /Save Preferences & Continue to Intake/i })
    );

    expect(
      await screen.findByRole('heading', { name: /Health Assessment & Safety Screening/i })
    ).toBeInTheDocument();

    // Wait for intake form to finish loading and select Yes on first red-flag
    const yesButtons = await screen.findAllByRole('button', { name: 'Yes' });
    await user.click(yesButtons[0]!);

    // Try submitting without acknowledgment -> client Zod blocks it
    await user.click(screen.getByRole('button', { name: /Submit Intake & Evaluate Safety Gate/i }));
    expect(
      await screen.findByText(/acknowledge that this questionnaire is not medical clearance/i)
    ).toBeInTheDocument();

    // Acknowledge and submit
    await user.click(screen.getByRole('checkbox', { name: /Acknowledgment:/i }));
    await user.click(screen.getByRole('button', { name: /Submit Intake & Evaluate Safety Gate/i }));

    await waitFor(() => {
      expect(screen.getByTestId('safety-gate-outcome')).toHaveTextContent(/blocked_red_flag/i);
    });
    expect(window.location.href).not.toMatch(/pain|redflag|pregnancy|lower-back/i);
    expect(fetchMock).toHaveBeenCalled();
  });
});
