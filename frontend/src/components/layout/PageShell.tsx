import { useEffect, useState, type ReactNode } from 'react';
import { WifiOff } from 'lucide-react';
import { type UiLanguage } from '../../theme/yogaCopy';
import { FallingLeaves } from '../editorial/FallingLeaves';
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
  language,
  onToggleLanguage,
  className = '',
}: PageShellProps) {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#10271D] text-[#FAF7EF]">
      <FallingLeaves />
      <Navbar language={language} onToggleLanguage={onToggleLanguage} />
      {!isOnline && (
        <div
          role="status"
          className="border-b border-[#B9A16A] bg-[#F7EEDB] px-4 py-2 text-center text-xs font-medium text-[#4C3B16]"
        >
          <span className="inline-flex items-center gap-2">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            Offline mode detected — local browser camera tracking stays active, while server sync,
            charts, and PDF export pause until reconnected.
          </span>
        </div>
      )}
      <main id="main-content" className={`flex-1 ${className}`}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
