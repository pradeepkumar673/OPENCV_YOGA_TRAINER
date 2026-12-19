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
    <header className="sticky top-0 z-40 border-b border-[#B9A16A]/20 bg-[#10271D]/95 text-[#FAF7EF] backdrop-blur">
      {/* Top-bar botanical canopy framing extending from the upper viewport edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] overflow-hidden select-none opacity-80"
      >
        <img
          src="/images/tree-branch-right.png"
          alt=""
          decoding="async"
          draggable={false}
          className="branch-leaf-sway absolute -top-3 -left-8 w-44 -scale-x-100 object-contain sm:w-56 lg:w-64"
        />
        <img
          src="/images/tree-branch-right.png"
          alt=""
          decoding="async"
          draggable={false}
          className="branch-leaf-sway absolute -top-3 -right-8 w-44 object-contain sm:w-56 lg:w-64"
        />
      </div>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[#B9A16A] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#10271D]"
      >
        Skip to main content
      </a>

      <div className="relative z-20 mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#B9A16A]/60 bg-[#183629] text-[#B9A16A]">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              eco
            </span>
          </span>
          <span className="font-editorial text-xl font-semibold tracking-wider text-[#FAF7EF] uppercase">
            SanaMotion
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          <a
            href="/#how-it-works"
            className="text-xs font-medium tracking-[0.14em] text-[#FAF7EF]/75 uppercase transition-colors hover:text-[#B9A16A]"
          >
            Method
          </a>
          <a
            href="/#features"
            className="text-xs font-medium tracking-[0.14em] text-[#FAF7EF]/75 uppercase transition-colors hover:text-[#B9A16A]"
          >
            Intelligence
          </a>
          <Link
            to="/poses"
            className="text-xs font-medium tracking-[0.14em] text-[#FAF7EF]/75 uppercase transition-colors hover:text-[#B9A16A]"
          >
            Pose Library
          </Link>
          <a
            href="/#safety"
            className="text-xs font-medium tracking-[0.14em] text-[#FAF7EF]/75 uppercase transition-colors hover:text-[#B9A16A]"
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
            className="hidden items-center gap-1.5 rounded-md border border-[#B9A16A]/35 bg-[#183629] px-3 py-1.5 text-xs font-medium text-[#FAF7EF] transition hover:border-[#B9A16A] sm:inline-flex"
          >
            <Languages className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
            <span>{language === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
          </button>

          {authStatus === 'authenticated' ? (
            <>
              <NavLink
                to="/dashboard"
                className="inline-flex min-h-9 items-center justify-center rounded-md border border-[#B9A16A]/40 bg-transparent px-4 py-1.5 text-xs font-medium tracking-wider text-[#FAF7EF] uppercase transition hover:bg-[#183629]"
              >
                Dashboard
              </NavLink>
              <Link
                to="/session"
                className="inline-flex min-h-9 items-center justify-center rounded-md bg-[#B9A16A] px-4 py-1.5 text-xs font-semibold tracking-wider text-[#10271D] uppercase transition hover:bg-[#cbb37c]"
              >
                Start Session
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/sign-in"
                className="inline-flex min-h-9 items-center justify-center rounded-md border border-[#B9A16A]/40 bg-transparent px-4 py-1.5 text-xs font-medium tracking-wider text-[#FAF7EF] uppercase transition hover:bg-[#183629]"
              >
                Sign In
              </Link>
              <Link
                to="/onboarding"
                className="inline-flex min-h-9 items-center justify-center rounded-md bg-[#B9A16A] px-4 py-1.5 text-xs font-semibold tracking-wider text-[#10271D] uppercase transition hover:bg-[#cbb37c]"
              >
                Get Started
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#B9A16A]/35 text-[#FAF7EF] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#B9A16A]/20 bg-[#10271D] px-4 py-4 md:hidden"
        >
          <nav className="flex flex-col gap-2" aria-label="Mobile Navigation">
            <a
              href="/#how-it-works"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-xs font-medium tracking-wider text-[#FAF7EF] uppercase hover:bg-[#183629]"
            >
              Method
            </a>
            <a
              href="/#features"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-xs font-medium tracking-wider text-[#FAF7EF] uppercase hover:bg-[#183629]"
            >
              Intelligence
            </a>
            <Link
              to="/poses"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-xs font-medium tracking-wider text-[#FAF7EF] uppercase hover:bg-[#183629]"
            >
              Pose Library
            </Link>
            <a
              href="/#safety"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-xs font-medium tracking-wider text-[#FAF7EF] uppercase hover:bg-[#183629]"
            >
              Safety
            </a>
            <button
              type="button"
              onClick={onToggleLanguage}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium text-[#B9A16A] hover:bg-[#183629]"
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
