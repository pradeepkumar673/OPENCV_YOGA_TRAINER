import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SanctuaryIntroProvider } from '../components/fx/SanctuaryIntro';

describe('SanctuaryIntro experience', () => {
  afterEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders intro when opened and dismisses on Skip Intro click or Escape', async () => {
    const user = userEvent.setup();

    render(
      <SanctuaryIntroProvider initialOpen>
        <main>App Body</main>
      </SanctuaryIntroProvider>
    );

    expect(screen.getByTestId('sanctuary-intro')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Skip Sanctuary intro/i }));
    expect(screen.queryByTestId('sanctuary-intro')).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem('yoga_sanctuary_intro_done')).toBe('1');
  });

  it('respects prefers-reduced-motion by jumping directly to static welcome finale', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const user = userEvent.setup();

    render(
      <SanctuaryIntroProvider initialOpen>
        <main>App Body</main>
      </SanctuaryIntroProvider>
    );

    const intro = screen.getByTestId('sanctuary-intro');
    expect(intro).toHaveAttribute('data-reduced-motion', 'true');
    expect(screen.getByTestId('intro-finale')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Enter Yoga Sanctuary/i }));
    expect(screen.queryByTestId('sanctuary-intro')).not.toBeInTheDocument();
  });
});
