import type { ReactNode } from 'react';
import { type UiLanguage } from '../../theme/yogaCopy';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export interface PageShellProps {
  children: ReactNode;
  transparentHeader?: boolean;
  language: UiLanguage;
  onToggleLanguage: () => void;
  className?: string;
}

export function PageShell({
  children,
  transparentHeader = false,
  language,
  onToggleLanguage,
  className = '',
}: PageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#14231B] text-[#FAF6EC]">
      <Navbar
        transparentOverHero={transparentHeader}
        language={language}
        onToggleLanguage={onToggleLanguage}
      />
      <main id="main-content" className={`flex-1 ${className}`}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
