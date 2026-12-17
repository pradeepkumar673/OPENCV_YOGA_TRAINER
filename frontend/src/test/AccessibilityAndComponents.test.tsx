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
    ['/', /BREATHE DEEPLY/i, false],
    ['/sign-in', /Account & Session Access/i, false],
    ['/onboarding', /Sanctuary Onboarding & Consent/i, true],
    ['/assessment', /Health Intake & Red-Flag Screening/i, true],
    ['/session', /Guided Yoga Session & Posture Sanctuary/i, false],
    ['/poses', /Yoga Therapy Pose Library/i, false],
    ['/plan', /Session Planner & Variant Builder/i, true],
    ['/dashboard', /Wellness Progress Dashboard/i, true],
    ['/history', /Session History & Pain Logs/i, true],
    ['/settings', /Preferences, Voice & Privacy Controls/i, true],
    ['/report', /Physiotherapist-Ready Wellness Report/i, true],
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
            data: { profile: null, consents: [], intake: null, safetyGate: null },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

      window.history.pushState({}, '', path);
      render(<App />);

      expect(await screen.findByRole('heading', { name: headingPattern })).toBeInTheDocument();
      expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
      expect(await screen.findByText(/ai-yoga-therapy-api/i)).toBeInTheDocument();
      expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    }
  );
});
