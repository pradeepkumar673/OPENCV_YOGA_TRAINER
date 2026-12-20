import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

vi.mock('../components/ui/sakugaFXBridge.js', () => ({
  syncSakugaTheme: () => {},
  fireSakugaEffect: () => {},
  fireSakugaAtPoint: () => {},
  attachGlobalSakugaDelegation: () => () => {},
}));
