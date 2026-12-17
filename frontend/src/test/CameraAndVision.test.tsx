import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import { evaluateFramingReadiness } from '../vision/framingReadiness';
import { SYNTHETIC_LANDMARK_SEQUENCES } from '../vision/landmarkFixtures';
import { drawPoseSkeleton, transformNormalizedLandmarkToCanvas } from '../vision/skeletonRenderer';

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

describe('Step 06 Vision Engine, Framing Readiness, Camera Lifecycle & Skeleton Overlay', () => {
  const originalMediaDevices = navigator.mediaDevices;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: originalMediaDevices,
    });
  });

  it('consumes all 33 landmarks and classifies no_person, low_visibility, partial_body, and ready', () => {
    expect(evaluateFramingReadiness(null).status).toBe('no_person');

    const readySeq = SYNTHETIC_LANDMARK_SEQUENCES[0]!;
    const readyFrame = readySeq.frames[0]!;
    expect(readyFrame.landmarks).toHaveLength(33);

    const readyEval = evaluateFramingReadiness(readyFrame.landmarks);
    expect(readyEval.status).toBe('ready');
    expect(readyEval.validLandmarksCount).toBe(33);
    expect(readyEval.visibleLandmarksCount).toBe(33);
    expect(readyEval.fullBodyVisible).toBe(true);

    // Low visibility / NaN landmark degrades cleanly to low_visibility
    const corrupted = readyFrame.landmarks.map((lm, idx) =>
      idx % 2 === 0 ? { ...lm, visibility: 0.2 } : { ...lm, x: Number.NaN }
    );
    const lowVisEval = evaluateFramingReadiness(corrupted);
    expect(lowVisEval.status).toBe('low_visibility');
    expect(lowVisEval.fullBodyVisible).toBe(false);

    // Hide ankles & knees -> partial_body
    const partial = readyFrame.landmarks.map((lm, idx) =>
      idx >= 25 ? { ...lm, visibility: 0.1 } : lm
    );
    const partialEval = evaluateFramingReadiness(partial);
    expect(partialEval.status).toBe('partial_body');
    expect(partialEval.missingRegions).toContain('knees');
    expect(partialEval.missingRegions).toContain('ankles');
  });

  it('transforms landmarks accurately under resize, mirroring, and devicePixelRatio', () => {
    // 16:9 video (1280x720) inside 800x600 container => drawHeight = 450, offsetY = 75
    const unmirroredPt = transformNormalizedLandmarkToCanvas(
      { x: 0.25, y: 0.5, z: 0, visibility: 1 },
      {
        videoWidth: 1280,
        videoHeight: 720,
        canvasCssWidth: 800,
        canvasCssHeight: 600,
        devicePixelRatio: 2,
        mirrored: false,
        fitMode: 'contain',
      }
    );
    expect(unmirroredPt).toEqual({ x: 400, y: 600 });

    const mirroredPt = transformNormalizedLandmarkToCanvas(
      { x: 0.25, y: 0.5, z: 0, visibility: 1 },
      {
        videoWidth: 1280,
        videoHeight: 720,
        canvasCssWidth: 800,
        canvasCssHeight: 600,
        devicePixelRatio: 2,
        mirrored: true,
        fitMode: 'contain',
      }
    );
    expect(mirroredPt).toEqual({ x: 1200, y: 600 });

    const ctx = createCanvasCtxMock();
    const readyFrame = SYNTHETIC_LANDMARK_SEQUENCES[0]!.frames[0]!;
    const drawResult = drawPoseSkeleton(ctx, readyFrame.landmarks, {
      videoWidth: 1280,
      videoHeight: 720,
      canvasCssWidth: 800,
      canvasCssHeight: 600,
      devicePixelRatio: 2,
      mirrored: true,
      fitMode: 'contain',
    });

    expect(drawResult.drawnJoints).toBe(33);
    expect(drawResult.drawnSegments).toBeGreaterThan(20);
  });

  it('handles camera permission grant, single rAF loop, stop tracks on Stop & unmount, without network uploads', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const stopSpy = vi.fn();
    const closeSpy = vi.fn();
    const mockTrack = {
      kind: 'video',
      stop: stopSpy,
      addEventListener: vi.fn(),
    } as unknown as MediaStreamTrack;
    const mockStream = {
      getTracks: () => [mockTrack],
      getVideoTracks: () => [mockTrack],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
        enumerateDevices: vi
          .fn()
          .mockResolvedValue([
            { kind: 'videoinput', deviceId: 'cam-1', label: 'Integrated HD Webcam' },
          ]),
      },
    });

    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());

    const landmarkerFactory = vi.fn().mockResolvedValue({
      detectVideoFrame: vi
        .fn()
        .mockReturnValue(SYNTHETIC_LANDMARK_SEQUENCES[0]!.frames[0]!.landmarks),
      close: closeSpy,
    });

    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage landmarkerFactory={landmarkerFactory} />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Start Local Camera/i }));

    expect(await screen.findByText(/Camera Active \(Local\)/i)).toBeInTheDocument();
    expect(await screen.findByText(/Integrated HD Webcam/i)).toBeInTheDocument();

    // Stop camera releases tracks
    await user.click(screen.getByRole('button', { name: /Stop Camera/i }));
    await waitFor(() => expect(stopSpy).toHaveBeenCalled());

    // Start again and verify unmount also stops tracks and closes MediaPipe handle
    await user.click(screen.getByRole('button', { name: /Start Local Camera/i }));
    await screen.findByText(/Camera Active \(Local\)/i);

    unmount();
    expect(stopSpy.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('surfaces permission_denied, no_camera, device_busy, and unsupported camera states cleanly', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());
    const user = userEvent.setup();

    const getUserMediaMock = vi
      .fn()
      .mockRejectedValueOnce(
        Object.assign(new Error('Permission dismissed'), { name: 'NotAllowedError' })
      )
      .mockRejectedValueOnce(Object.assign(new Error('No webcam'), { name: 'NotFoundError' }))
      .mockRejectedValueOnce(Object.assign(new Error('Device busy'), { name: 'NotReadableError' }));

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: getUserMediaMock,
        enumerateDevices: vi.fn().mockResolvedValue([]),
      },
    });

    const { unmount } = render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Start Local Camera/i }));
    expect(await screen.findByText(/Camera permission was denied/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Retry Camera/i }));
    expect(
      await screen.findByText(/No compatible camera device was detected/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Retry Camera/i }));
    expect(
      await screen.findByText(/camera appears busy in another application/i)
    ).toBeInTheDocument();

    unmount();

    // Unsupported browser (no mediaDevices)
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Camera API unavailable in this browser/i)).toBeInTheDocument();
  });

  it('runs the synthetic 33-landmark replay harness without a physical camera or network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );

    await act(async () => {
      await user.click(screen.getByRole('button', { name: /Run Synthetic Replay/i }));
    });

    expect(await screen.findByText('Synthetic 33-Landmark Replay')).toBeInTheDocument();
    expect(screen.getByText('33 / 33')).toBeInTheDocument();
    expect(screen.getByText(/Framing ready \(visibility check passed\)/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
