import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { selectBestVoiceForLanguage, speakCueText } from '../audio/speechService';
import { ToastProvider } from '../components/ui/Toast';
import { CameraPoseStage } from '../components/session/CameraPoseStage';
import { SettingsPage } from '../pages/SettingsPage';
import { useVoiceStore } from '../store/useVoiceStore';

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

describe('Step 08 Guided Session Player, Correction Queue Speech & Voice Settings', () => {
  const originalSpeech = window.speechSynthesis;
  const originalUtterance = window.SpeechSynthesisUtterance;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: originalSpeech,
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: originalUtterance,
    });
    useVoiceStore.setState({
      muted: false,
      volume: 0.85,
      voiceLanguage: 'en',
      selectedVoiceURI: '',
      autoSpeakCues: true,
    });
  });

  it('matches ta-IN and en-IN voices cleanly and falls back honestly to captions when Tamil voice is missing', () => {
    const sampleVoices = [
      { voiceURI: 'en-us', name: 'US English', lang: 'en-US', localService: true },
      { voiceURI: 'en-in', name: 'Indian English', lang: 'en-IN', localService: true },
    ];

    expect(selectBestVoiceForLanguage(sampleVoices, 'en')?.voiceURI).toBe('en-in');
    expect(selectBestVoiceForLanguage(sampleVoices, 'ta')).toBeNull();

    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();

    class FakeUtterance {
      text: string;
      lang = '';
      volume = 1;
      rate = 1;
      pitch = 1;
      voice: unknown = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => sampleVoices,
        speak: speakSpy,
        cancel: cancelSpy,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: FakeUtterance,
    });

    // Missing Tamil voice -> MUST NOT call speak() or lie that speech succeeded
    const missingTamil = speakCueText({
      textEn: 'Relax shoulders',
      textTa: 'தோள்களைத் தளர்த்தவும்',
      targetLanguage: 'ta',
      muted: false,
      volume: 0.8,
    });
    expect(missingTamil.spoken).toBe(false);
    expect(missingTamil.status).toBe('voice_unavailable_fallback_text');
    expect(missingTamil.captionTa).toBe('தோள்களைத் தளர்த்தவும்');
    expect(speakSpy).not.toHaveBeenCalled();

    // Available English voice -> calls speak() cleanly
    const spokenEn = speakCueText({
      textEn: 'Relax shoulders',
      textTa: 'தோள்களைத் தளர்த்தவும்',
      targetLanguage: 'en',
      muted: false,
      volume: 0.8,
    });
    expect(spokenEn.spoken).toBe(true);
    expect(spokenEn.voiceLang).toBe('en-IN');
    expect(speakSpy).toHaveBeenCalledTimes(1);
  });

  it('controls guided session play, pause, skip (cancelling stale speech), tab backgrounding, variant swap, and end confirmation', async () => {
    const cancelSpy = vi.fn();
    class FakeUtterance {
      text: string;
      lang = '';
      volume = 1;
      rate = 1;
      pitch = 1;
      voice: unknown = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [],
        speak: vi.fn(),
        cancel: cancelSpy,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: FakeUtterance,
    });

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(createCanvasCtxMock());
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ToastProvider>
          <CameraPoseStage />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Pose 1 of 4/i)).toBeInTheDocument();
    expect(screen.getByText(/Session: ready/i)).toBeInTheDocument();

    // Start guided session -> running
    await user.click(screen.getByRole('button', { name: /Start Guided Session/i }));
    expect(screen.getByText(/Session: running/i)).toBeInTheDocument();

    // Tab backgrounding pauses active session and cancels stale speech cleanly
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    await act(async () => {
      fireEvent(document, new Event('visibilitychange'));
    });
    expect(screen.getByText(/Session: paused/i)).toBeInTheDocument();
    expect(cancelSpy).toHaveBeenCalled();

    // Restore visibility and resume
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    await user.click(screen.getByRole('button', { name: /Resume Session/i }));
    expect(screen.getByText(/Session: running/i)).toBeInTheDocument();

    // Switch variant safely inside player -> emits caption cleanly
    await user.selectOptions(
      screen.getByLabelText(/Easier Variant for Active Pose/i),
      'chair-supported-mountain'
    );
    expect(await screen.findByText(/Switched to the gentler variant/i)).toBeInTheDocument();
    expect(screen.getByText(/எளிய மாற்று நிலைக்கு மாற்றப்பட்டது/i)).toBeInTheDocument();

    // Skip Pose cancels speech and advances to Pose 2 of 4
    await user.click(screen.getByRole('button', { name: /Skip Pose/i }));
    expect(screen.getByText(/Pose 2 of 4/i)).toBeInTheDocument();

    // End Session opens confirmation dialog and stops cleanly on confirm
    await user.click(screen.getByRole('button', { name: /^End Session$/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm End Session/i }));
    expect(screen.getByText(/Session: stopped/i)).toBeInTheDocument();
  });

  it('allows testing English and Tamil voice playback and fallback notices in SettingsPage', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <SettingsPage language="en" onToggleLanguage={() => {}} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /Preferences, Voice & Privacy Controls/i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Test Tamil/i }));
    expect(await screen.findByText(/Text Caption Fallback Active/i)).toBeInTheDocument();
    expect(
      screen.getByText(/மூச்சை மெதுவாக இழுத்து தோள்களைத் தளர்வாக வைத்திருக்கவும்/i)
    ).toBeInTheDocument();
  });
});
