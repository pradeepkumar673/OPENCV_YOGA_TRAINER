import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Languages, Menu, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { type UiLanguage } from '../../theme/yogaCopy';

export interface NavbarProps {
  transparentOverHero?: boolean;
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function Navbar({ language, onToggleLanguage }: NavbarProps) {
  const authStatus = useAuthStore((s) => s.status);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE5DE] bg-[#FFFFFF]/95 backdrop-blur">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#315C47] focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#315C47] text-white">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              accessibility_new
            </span>
          </span>
          <span className="font-title text-base font-semibold text-[#202824]">SanaMotion AI</span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          <a
            href="/#features"
            className="text-sm font-medium text-[#58605B] transition-colors hover:text-[#202824]"
          >
            Features
          </a>
          <a
            href="/#how-it-works"
            className="text-sm font-medium text-[#58605B] transition-colors hover:text-[#202824]"
          >
            How It Works
          </a>
          <Link
            to="/poses"
            className="text-sm font-medium text-[#58605B] transition-colors hover:text-[#202824]"
          >
            Pose Library
          </Link>
          <a
            href="/#safety"
            className="text-sm font-medium text-[#58605B] transition-colors hover:text-[#202824]"
          >
            Safety
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={
              language === 'en' ? 'Switch language to Tamil' : 'Switch language to English'
            }
            className="hidden items-center gap-1.5 rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#202824] transition hover:bg-[#EFEFEB] sm:inline-flex"
          >
            <Languages className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
            <span>{language === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
          </button>

          {authStatus === 'authenticated' ? (
            <>
              <NavLink
                to="/dashboard"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
              >
                Dashboard
              </NavLink>
              <Link
                to="/session"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#315C47] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1B382A]"
              >
                Start Session
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/sign-in"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
              >
                Sign In
              </Link>
              <Link
                to="/onboarding"
                className="inline-flex min-h-10 items-center justify-center rounded-lg bg-[#315C47] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1B382A]"
              >
                Get Started
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE5DE] text-[#202824] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#DCE5DE] bg-[#FFFFFF] px-4 py-4 md:hidden"
        >
          <nav className="flex flex-col gap-2" aria-label="Mobile Navigation">
            <a
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#202824] hover:bg-[#EFEFEB]"
            >
              Features
            </a>
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#202824] hover:bg-[#EFEFEB]"
            >
              How It Works
            </a>
            <Link
              to="/poses"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#202824] hover:bg-[#EFEFEB]"
            >
              Pose Library
            </Link>
            <a
              href="/#safety"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#202824] hover:bg-[#EFEFEB]"
            >
              Safety
            </a>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#315C47] hover:bg-[#EFEFEB]"
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              <span>{language === 'en' ? 'Switch to Tamil (தமிழ்)' : 'Switch to English'}</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
