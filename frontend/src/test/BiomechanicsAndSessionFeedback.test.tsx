import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { CameraPoseStage } from '../components/session/CameraPoseStage';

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

describe('Step 07 Live Joint Rules, Calibration, Coverage & Safety Interruption UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays green target alignment on neutral synthetic stance and triggers safety interruption with manual resume', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );

    // Run mountain-ready fixture -> green aligned joint rule & calibrated/coverage display
    await act(async () => {
      await user.click(screen.getByRole('button', { name: /Run Synthetic Replay/i }));
    });

    expect(await screen.findByText(/Form: Aligned \(Green\)/i)).toBeInTheDocument();
    expect(screen.getByText(/torso_upright_alignment/i)).toBeInTheDocument();
    expect(screen.getAllByText('100%')).toHaveLength(2);

    // Switch sequence to out-of-range-tilt -> shows red outside-target status
    await user.selectOptions(
      screen.getByLabelText(/Synthetic Test Sequence/i),
      'out-of-range-tilt'
    );
    expect(await screen.findByText(/Form: Outside Target \(Red\)/i)).toBeInTheDocument();

    // Trigger manual Pain / Dizziness Stop -> pauses and offers variant
    await user.click(screen.getByRole('button', { name: /Pain \/ Dizziness Stop/i }));
    expect(await screen.findByText(/Safety Interruption — Practice Paused/i)).toBeInTheDocument();
    expect(screen.getByText(/resume automatically/i)).toBeInTheDocument();

    const variantBtn = screen.getByRole('button', {
      name: /Switch to Variant: Seated Tall Mountain/i,
    });
    expect(variantBtn).toBeInTheDocument();

    await user.click(variantBtn);
    expect(screen.queryByText(/Safety Interruption — Practice Paused/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Seated Tall Mountain \(Chair Variant\) · Demo Rules/i)
    ).toBeInTheDocument();
  });
});
