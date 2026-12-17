import { createContext, useContext } from 'react';

export interface SanctuaryIntroContextValue {
  isOpen: boolean;
  replayIntro: () => void;
  dismissIntro: () => void;
}

export const SanctuaryIntroContext = createContext<SanctuaryIntroContextValue>({
  isOpen: false,
  replayIntro: () => {},
  dismissIntro: () => {},
});

export function useSanctuaryIntro(): SanctuaryIntroContextValue {
  return useContext(SanctuaryIntroContext);
}
