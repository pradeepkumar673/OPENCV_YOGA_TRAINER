import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { STARTER_POSE_CATALOG, type PoseDto } from '@yoga/shared';
import { ToastProvider } from '../components/ui/Toast';
import { MuscleAnatomyPanel } from '../components/session/MuscleAnatomyPanel';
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

describe('Step 09 Muscle Anatomy SVG Map & Pose-to-Muscle Explanation UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('highlights only mapped primary/secondary muscles, toggles front/back view, and supports keyboard selection', async () => {
    const user = userEvent.setup();
    const mountain = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;

    render(
      <MuscleAnatomyPanel
        pose={mountain}
        depthProxy={{
          available: true,
          smoothedDepth: 0.82,
          rawDepth: 0.82,
          label:
            'Estimated Position / Target-Range Proximity (Visual Geometry Proxy — Not EMG Activation)',
        }}
      />
    );

    // Non-EMG disclosure & depth proxy value visible
    expect(screen.getByText(/Not EMG · Visual Only/i)).toBeInTheDocument();
    expect(screen.getByText(/82% target proximity/i)).toBeInTheDocument();

    // Tadasana front view: quadriceps (primary) and core_transverse (secondary) highlighted; obliques inactive
    const quadsRegion = document.getElementById('muscle-region-front-quadriceps')!;
    const coreRegion = document.getElementById('muscle-region-front-core_transverse')!;
    const obliquesRegion = document.getElementById('muscle-region-front-obliques')!;
    expect(quadsRegion).toHaveAttribute('data-role', 'primary');
    expect(coreRegion).toHaveAttribute('data-role', 'secondary');
    expect(obliquesRegion).toHaveAttribute('data-role', 'inactive');

    // Keyboard Enter selection updates explanation panel
    coreRegion.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByText(/Deep Postural Core/i)).toBeInTheDocument();

    // Toggle to Back View and verify SVG renders back silhouette with accessible title
    await user.click(screen.getByRole('button', { name: /Back View/i }));
    expect(
      screen.getByRole('img', { name: /Human muscle anatomy map \(back view\)/i })
    ).toBeInTheDocument();

    // Text list fallback renders cleanly
    await user.click(screen.getByRole('button', { name: /Text List View/i }));
    expect(screen.getByTestId('anatomy-text-fallback')).toBeInTheDocument();
  });

  it('surfaces diagnostic notice safely when pose contains unknown muscleRegionId and updates on pose switch', async () => {
    const user = userEvent.setup();
    const base = STARTER_POSE_CATALOG.find((p) => p.slug === 'tadasana-mountain')!;
    const badPose: PoseDto = {
      ...base,
      muscles: [
        ...base.muscles,
        {
          muscleRegionId: 'mystery_fascia_unknown',
          muscleNameEn: 'Unknown',
          muscleNameTa: 'தெரியாதது',
          involvementRole: 'secondary',
        },
      ],
    };

    render(
      <MuscleAnatomyPanel
        pose={badPose}
        depthProxy={{
          available: false,
          smoothedDepth: null,
          rawDepth: null,
          label:
            'Estimated Position / Target-Range Proximity (Visual Geometry Proxy — Not EMG Activation)',
        }}
      />
    );

    expect(screen.getByText(/Muscle Mapping Diagnostic Notice/i)).toBeInTheDocument();
    expect(screen.getByText(/mystery_fascia_unknown/i)).toBeInTheDocument();
    expect(screen.getByText(/Unavailable \(waiting for valid landmarks\)/i)).toBeInTheDocument();

    // Also verify integration inside CameraPoseStage: switching pose updates anatomy highlights
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());
    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.selectOptions(
      screen.getByLabelText(/Active Posture Rule Set/i),
      'ardha-uttanasana-wall'
    );

    // Ardha Uttanasana primary muscle is hamstrings (back view auto-selected!)
    expect(document.getElementById('muscle-region-back-hamstrings')).toHaveAttribute(
      'data-role',
      'primary'
    );

    // Running synthetic fixture updates depth proxy cleanly
    await act(async () => {
      await user.click(screen.getByRole('button', { name: /Run Synthetic Replay/i }));
    });
    expect(screen.getByText(/target proximity/i)).toBeInTheDocument();
  });
});
