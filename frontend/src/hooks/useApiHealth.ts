import { useCallback, useEffect, useState } from 'react';
import type { HealthResponse } from '@yoga/shared';
import { fetchApiHealth } from '../api/health';

export type ApiHealthState =
  | { status: 'loading' }
  | { status: 'success'; data: HealthResponse }
  | { status: 'error'; message: string };

export function useApiHealth() {
  const [state, setState] = useState<ApiHealthState>({ status: 'loading' });
  const [nonce, setNonce] = useState(0);

  const refresh = useCallback(() => {
    setState({ status: 'loading' });
    setNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchApiHealth(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ status: 'success', data });
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Unable to reach API.',
        });
      });

    return () => controller.abort();
  }, [nonce]);

  return { healthState: state, refreshHealth: refresh };
}
