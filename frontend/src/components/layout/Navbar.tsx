import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Flower2, Languages, Menu, Settings, Sparkles, User, X } from 'lucide-react';
import { useSanctuaryIntro } from '../fx/sanctuaryIntroContext';
import { useAuthStore } from '../../store/useAuthStore';
import { YOGA_COPY, type UiLanguage } from '../../theme/yogaCopy';
import { Tooltip } from '../ui/Tooltip';

const NAV_ITEMS = [
  {
    to: '/',
    label: 'Home',
    ta: 'முகப்பு',
    hint: 'Sanctuary overview & quick pose lookup',
    end: true,
  },
  {
    to: '/poses',
    label: 'Pose Library',
    ta: 'ஆசனங்கள்',
    hint: 'Condition-tagged poses & variants',
    end: false,
  },
  {
    to: '/assessment',
    label: 'Assessment',
    ta: 'மதிப்பீடு',
    hint: 'Intake & deterministic safety gate',
    end: false,
  },
  {
    to: '/plan',
    label: 'Planner',
    ta: 'திட்டம்',
    hint: '15–20 min safe routine & variant builder',
    end: false,
  },
  {
    to: '/session',
    label: 'Session',
    ta: 'பயிற்சி',
    hint: 'Guided camera, cues & muscle map',
    end: false,
  },
  {
    to: '/dashboard',
    label: 'Dashboard',
    ta: 'நல நிலை',
    hint: 'Streaks, pain & form trends',
    end: false,
  },
  { to: '/history', label: 'History', ta: 'வரலாறு', hint: 'Past sessions & pain logs', end: false },
  {
    to: '/report',
    label: 'Report',
    ta: 'அறிக்கை',
    hint: 'Physiotherapist wellness PDF',
    end: false,
  },
  {
    to: '/design-system',
    label: 'Codex',
    ta: 'வடிவமைப்பு',
    hint: 'Yoga Sanctuary design tokens & UI kit',
    end: false,
  },
];

function TornPaperEdge({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 20"
      preserveAspectRatio="none"
      className={`pointer-events-none block w-full select-none ${className}`}
    >
      <path
        d="M-8,-2 L1448,-2 L1448,10 C1385,14 1320,8 1255,12 C1190,16 1110,9 1040,13 C970,17 895,9 820,12 C745,15 675,8 600,13 C525,17 445,9 370,12 C295,15 220,8 145,13 C80,17 30,10 -8,12 Z"
        fill="#CEB382"
      />
      <path
        d="M-8,-2 L1448,-2 L1448,7 C1390,10 1332,5 1270,8 C1205,12 1140,6 1075,9 C1010,12 945,5 880,9 C815,12 750,5 685,8 C620,12 555,6 490,9 C425,12 360,5 295,9 C230,12 165,6 100,8 C50,10 15,6 -8,8 Z"
        fill="#E6D8BA"
      />
    </svg>
  );
}

export interface NavbarProps {
  transparentOverHero?: boolean;
  language: UiLanguage;
  onToggleLanguage: () => void;
}

export function Navbar({ transparentOverHero = false, language, onToggleLanguage }: NavbarProps) {
  const { replayIntro } = useSanctuaryIntro();
  const authStatus = useAuthStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!transparentOverHero) return undefined;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentOverHero]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const headerPos = transparentOverHero ? 'fixed inset-x-0 top-0' : 'sticky top-0';

  return (
    <header
      className={`${headerPos} z-[40] nav-torn-paper transition-shadow duration-300 ${
        scrolled ? 'shadow-[0_12px_28px_-12px_rgba(10,18,13,0.45)]' : ''
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:rounded focus:bg-[#14231B] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#FAF6EC]"
      >
        Skip to main content
      </a>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[#AA8950]/70"
      />

      <div className="relative z-10 mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 rounded py-0.5 pr-1 text-left transition"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#AA8950] bg-[#14231B] text-[#F4C8D2] shadow-sm transition group-hover:border-[#A94C36] group-hover:bg-[#203B2B]">
            <Flower2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="font-display block truncate text-base font-bold tracking-wide text-[#14231B] sm:text-lg">
              {YOGA_COPY.brandTitle[language]}
            </span>
            <span className="block truncate text-[9px] font-bold tracking-widest text-[#7A592D] uppercase sm:text-[10px]">
              {YOGA_COPY.brandSubtitle[language]}
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
          {NAV_ITEMS.map((item) => (
            <Tooltip key={item.to} content={item.hint} placement="bottom">
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-editorial-link rounded-md px-2.5 py-1.5 text-xs font-bold tracking-wide whitespace-nowrap transition xl:text-sm ${
                    isActive
                      ? 'border border-[#AA8950] bg-[#203B2B] text-[#FAF6EC] shadow-sm'
                      : 'text-[#211F1B] hover:bg-[#DFCFAF]/75 hover:text-[#294C36]'
                  }`
                }
              >
                {language === 'ta' ? item.ta : item.label}
              </NavLink>
            </Tooltip>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <Tooltip
            content={
              language === 'en' ? 'Switch UI labels to Tamil' : 'Switch UI labels to English'
            }
            placement="bottom"
          >
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={`Language: ${language === 'en' ? 'English' : 'Tamil'}. Click to switch.`}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-[#AA8950] bg-[#FAF6EC] px-2.5 text-xs font-bold text-[#211F1B] shadow-xs transition hover:bg-[#E5D7B9]"
            >
              <Languages className="h-3.5 w-3.5 text-[#A94C36]" aria-hidden="true" />
              <span>{language === 'en' ? 'EN / த' : 'தமிழ்'}</span>
            </button>
          </Tooltip>

          <div className="hidden items-center gap-1.5 md:flex">
            <Tooltip content="Replay Sanctuary welcome intro" placement="bottom">
              <button
                type="button"
                onClick={replayIntro}
                aria-label="Replay Sanctuary welcome intro"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#AA8950] bg-[#14231B] text-[#F4C8D2] shadow-sm transition hover:border-[#E9A6B7] hover:bg-[#203B2B]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </button>
            </Tooltip>

            <Tooltip content="Accessibility & voice settings" placement="bottom">
              <Link
                to="/settings"
                aria-label="Settings"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#AA8950] bg-[#203B2B] text-[#FAF6EC] shadow-sm transition hover:border-[#E9A6B7] hover:bg-[#14231B]"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Tooltip>

            <Link
              to="/sign-in"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#AA8950] bg-[#14231B] px-3 text-xs font-bold tracking-wide text-[#FAF6EC] shadow-sm transition hover:border-[#E9A6B7] hover:bg-[#203B2B]"
            >
              <User className="h-3.5 w-3.5 text-[#E9A6B7]" aria-hidden="true" />
              <span>
                {authStatus === 'authenticated' && authUser
                  ? authUser.displayName || 'Account'
                  : 'Sign In'}
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#AA8950] bg-[#14231B] text-[#FAF6EC] shadow-sm transition hover:bg-[#203B2B] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="relative z-10 border-t border-[#AA8950]/45 bg-[#E6D8BA] px-4 py-4 text-[#211F1B] lg:hidden"
        >
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-md border px-3 py-2 text-sm transition ${
                      isActive
                        ? 'border-[#AA8950] bg-[#203B2B] text-[#FAF6EC]'
                        : 'border-transparent text-[#211F1B] hover:border-[#AA8950]/50 hover:bg-[#DFCFAF]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="font-bold">{item.label}</span>
                      <span
                        className={`font-tamil text-xs font-semibold ${
                          isActive ? 'text-[#E5C98F]' : 'text-[#7A592D]'
                        }`}
                      >
                        {item.ta}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
            <li className="grid grid-cols-2 gap-2 border-t border-[#AA8950]/40 pt-3">
              <Link
                to="/onboarding"
                onClick={() => setMobileOpen(false)}
                className="rounded-md border border-[#AA8950] bg-[#FAF6EC] px-3 py-2 text-center text-xs font-bold text-[#211F1B]"
              >
                Onboarding
              </Link>
              <Link
                to="/sign-in"
                onClick={() => setMobileOpen(false)}
                className="rounded-md border border-[#AA8950] bg-[#14231B] px-3 py-2 text-center text-xs font-bold text-[#FAF6EC]"
              >
                Sign In
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  replayIntro();
                }}
                className="mt-1 flex w-full cursor-pointer items-center justify-between rounded-md border border-[#AA8950]/70 bg-[#203B2B] px-3 py-2 text-xs font-bold text-[#F4C8D2]"
              >
                <span>Sanctuary Welcome Intro</span>
                <span>Replay</span>
              </button>
            </li>
          </ul>
        </nav>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-full -mt-px overflow-hidden">
        <TornPaperEdge className="h-4 sm:h-5" />
      </div>
    </header>
  );
}
