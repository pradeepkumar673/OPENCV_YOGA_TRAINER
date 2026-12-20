export function syncSakugaTheme(): void;
export function fireSakugaEffect(target: HTMLElement | null, kind?: string): void;
export function fireSakugaAtPoint(x: number, y: number, kind?: string): void;
export function attachGlobalSakugaDelegation(): () => void;
