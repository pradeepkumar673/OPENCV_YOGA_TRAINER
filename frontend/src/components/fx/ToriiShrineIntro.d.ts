import type { ReactNode } from 'react';

export interface ToriiShrineIntroProviderProps {
  children: ReactNode;
  initialOpen?: boolean;
}

export function ToriiShrineIntroProvider(props: ToriiShrineIntroProviderProps): JSX.Element;
