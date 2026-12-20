import type { Context } from 'react';

export interface ToriiIntroContextValue {
  isOpen: boolean;
  replayIntro: () => void;
  dismissIntro: () => void;
  registerHostLifecycle: () => () => void;
  markComponentsReady: () => void;
}

export const SHRINE_INTRO_CONFIG: Record<string, unknown>;
export const ToriiIntroContext: Context<ToriiIntroContextValue>;
export function useToriiIntro(): ToriiIntroContextValue;
