import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

function mockHealthSuccess() {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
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

describe('App Sanctuary shell, live health, and bilingual toggle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.pushState({}, '', '/');
  });

  it('displays live /api/health telemetry on LandingPage without gaming copy', async () => {
    mockHealthSuccess();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /BREATHE DEEPLY\.\s*MOVE SAFELY\./i })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText(/ai-yoga-therapy-api/i).length).toBeGreaterThan(0);
    });

    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toMatch(/gaming intelligence|laptop compatibility|vram|fps|detonate/i);
  });

  it('shows error state on network failure and recovers on Try Again click', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('API Disconnected')).toBeInTheDocument();
    });

    fetchMock.mockResolvedValue(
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
    await user.click(screen.getByRole('button', { name: /Try Again/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/ai-yoga-therapy-api/i).length).toBeGreaterThan(0);
    });
  });

  it('switches header navigation labels between English and Tamil', async () => {
    mockHealthSuccess();
    render(<App />);

    const user = userEvent.setup();
    const langBtn = screen.getByRole('button', { name: /Language: English/i });
    await user.click(langBtn);

    expect(screen.getByRole('link', { name: 'ஆசனங்கள்' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'மதிப்பீடு' })).toBeInTheDocument();
  });
});
