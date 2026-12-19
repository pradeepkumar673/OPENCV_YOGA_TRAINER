import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

function mockHealthSuccess() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(
    async () =>
      new Response(
        JSON.stringify({
          status: 'ok',
          service: 'ai-yoga-therapy-api',
          version: '0.1.0',
          environment: 'test',
          timestamp: new Date().toISOString(),
          uptimeSeconds: 2.5,
          env: {
            ready: false,
            configured: ['PORT', 'NODE_ENV'],
            missing: ['DATABASE_URL'],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
  );
}

describe('App SanaMotion AI shell, live health, and bilingual toggle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('displays live /api/health telemetry on LandingPage without gaming copy', async () => {
    mockHealthSuccess();
    render(<App />);

    expect(
      screen.getByRole('heading', {
        name: /Personalized Yoga Therapy Guided by Real-Time AI Posture Analysis/i,
      })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Healthy/i)).toBeInTheDocument();
    });

    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toMatch(/gaming intelligence|laptop compatibility|vram|detonate/i);
  });

  it('shows offline state on network failure and recovers on retry click', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getAllByText(/Offline/i).length).toBeGreaterThan(0);
    });

    fetchMock.mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            status: 'ok',
            service: 'ai-yoga-therapy-api',
            version: '0.1.0',
            environment: 'test',
            timestamp: new Date().toISOString(),
            uptimeSeconds: 4.0,
            env: { ready: true, configured: ['PORT'], missing: [] },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Retry API health check/i }));

    await waitFor(() => {
      expect(screen.getByText(/Healthy/i)).toBeInTheDocument();
    });
  });

  it('switches hero copy between English and Tamil', async () => {
    mockHealthSuccess();
    render(<App />);

    const user = userEvent.setup();
    const langBtn = screen.getByRole('button', { name: /Switch language to Tamil/i });
    await user.click(langBtn);

    expect(
      screen.getByRole('heading', {
        name: /நிகழ்நேர AI தோரணை பகுப்பாய்வுடன்/i,
      })
    ).toBeInTheDocument();
  });
});
