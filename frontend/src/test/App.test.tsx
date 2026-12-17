import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

describe('App Step 01 shell and health check', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays live /api/health data when API responds successfully', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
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

    render(<App />);

    expect(screen.getByText(/Checking \/api\/health/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('ai-yoga-therapy-api')).toBeInTheDocument();
    });
    expect(screen.getByText('ok')).toBeInTheDocument();
    expect(screen.getByText('Pending Step 02')).toBeInTheDocument();
  });

  it('shows error state on network failure and recovers on Refresh click', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'ok',
            service: 'ai-yoga-therapy-api',
            version: '0.1.0',
            environment: 'test',
            timestamp: new Date().toISOString(),
            uptimeSeconds: 3.1,
            env: {
              ready: true,
              configured: ['PORT'],
              missing: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('API Disconnected')).toBeInTheDocument();
    });
    expect(screen.getByText('Network offline')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Refresh/i }));

    await waitFor(() => {
      expect(screen.getByText('ai-yoga-therapy-api')).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
