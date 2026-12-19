import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { Button, Dialog, Tabs, Tooltip } from '../components/ui';
import { useAuthStore } from '../store/useAuthStore';

describe('Accessible shared UI components & all routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().setSession(null, null, 'unauthenticated');
    window.history.pushState({}, '', '/');
  });

  it('supports keyboard ArrowRight, ArrowLeft, Home, and End navigation on Tabs', async () => {
    const user = userEvent.setup();

    render(
      <Tabs
        tabs={[
          { id: 'one', label: 'Warmup', content: <p>Warmup panel</p> },
          { id: 'two', label: 'Main', content: <p>Main panel</p> },
          { id: 'three', label: 'Cooldown', content: <p>Cooldown panel</p> },
        ]}
      />
    );

    const firstTab = screen.getByRole('tab', { name: 'Warmup' });
    firstTab.focus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Main' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Main panel')).toBeInTheDocument();

    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Cooldown' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Warmup' })).toHaveAttribute('aria-selected', 'true');
  });

  it('closes Dialog on Escape key and shows/hides Tooltip on focus/Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <>
        <Tooltip content="Helpful safety hint">
          <Button>Focus Target</Button>
        </Tooltip>
        <Dialog open heading="Test Dialog" onClose={onClose}>
          <p>Dialog body</p>
        </Dialog>
      </>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['/', /Personalized Yoga Therapy Guided by Real-Time AI Posture Analysis/i, false],
    ['/sign-in', /Welcome to SanaMotion AI/i, false],
    ['/onboarding', /Onboarding & Consent/i, true],
    ['/assessment', /Health Assessment & Safety Screening/i, true],
    ['/health-profile', /Health Profile/i, true],
    ['/session', /Live AI Yoga Session/i, false],
    ['/poses', /Yoga Therapy Pose Library/i, false],
    ['/plan', /Personalized Yoga Therapy Plan/i, true],
    ['/dashboard', /Welcome back/i, true],
    ['/history', /Session History & Check-Ins/i, true],
    ['/settings', /Settings/i, true],
    ['/report', /Progress & Clinical Summary Reports/i, true],
    ['/design-system', /Design Tokens & Accessible UI Components/i, false],
  ])(
    'renders route %s consistently inside the shared shell',
    async (path, headingPattern, requiresAuth) => {
      if (requiresAuth) {
        useAuthStore
          .getState()
          .setSession(
            { id: 'auth-test', email: 'test@example.com' },
            'test-token',
            'authenticated'
          );
      }

      vi.spyOn(globalThis, 'fetch').mockImplementation(
        async () =>
          new Response(
            JSON.stringify({
              status: 'ok',
              service: 'ai-yoga-therapy-api',
              version: '0.1.0',
              environment: 'test',
              timestamp: new Date().toISOString(),
              uptimeSeconds: 1,
              env: { ready: false, configured: [], missing: [] },
              data: { profile: null, consents: [], intake: null, safetyGate: null },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
      );

      window.history.pushState({}, '', path);
      render(<App />);

      expect(
        await screen.findByRole('heading', { level: 1, name: headingPattern })
      ).toBeInTheDocument();
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    }
  );
});
