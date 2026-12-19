import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  History,
  Languages,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  UserCheck,
  Video,
  WifiOff,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { type UiLanguage } from '../../theme/yogaCopy';
import { cn } from '../../lib/utils';
import { FallingLeaves } from '../editorial/FallingLeaves';
import { TreeBranchDivider } from '../editorial/TreeBranchDivider';

const SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/plan', label: 'My Therapy Plan', icon: CalendarDays, end: false },
  { to: '/poses', label: 'Pose Library', icon: Sparkles, end: false },
  { to: '/session', label: 'Start Session', icon: Video, end: false },
  { to: '/report', label: 'Progress', icon: Activity, end: false },
  { to: '/health-profile', label: 'Health Profile', icon: UserCheck, end: false },
  { to: '/onboarding', label: 'Safety Intake', icon: ClipboardList, end: false },
  { to: '/history', label: 'Session History', icon: History, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
] as const;

const MOBILE_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/plan', label: 'Plan', icon: CalendarDays },
  { to: '/session', label: 'Session', icon: Video },
  { to: '/report', label: 'Progress', icon: Activity },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export interface WorkspaceShellProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  language: UiLanguage;
  onToggleLanguage: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
}

export function WorkspaceShell({
  title,
  subtitle,
  eyebrow = 'SANAMOTION WELLNESS WORKSPACE',
  language,
  onToggleLanguage,
  headerActions,
  children,
  maxWidthClass = 'max-w-7xl',
}: WorkspaceShellProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isLiveSessionRoute = pathname.startsWith('/session');
  const authStatus = useAuthStore((s) => s.status);
  const authUser = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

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

  const displayName = authUser?.displayName || authUser?.email?.split('@')[0] || 'Maya Lin';

  return (
    <div className="bg-traditional-cream relative flex min-h-screen flex-col text-[#242923] lg:flex-row">
      {!isLiveSessionRoute && <FallingLeaves />}
      {/* Persistent Deep Forest Editorial Sidebar */}
      <aside className="no-print hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-[#B9A16A]/20 bg-[#10271D] p-6 text-[#FAF7EF] lg:flex">
        <div className="flex flex-col gap-8">
          <Link to="/" className="flex items-center gap-3 px-1">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#B9A16A]/60 bg-[#183629] text-[#B9A16A]">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                eco
              </span>
            </span>
            <span className="font-editorial text-xl font-semibold tracking-wider uppercase">
              SanaMotion
            </span>
          </Link>

          <nav className="flex flex-col gap-1" aria-label="Main navigation">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-md px-3.5 py-2.5 text-xs font-medium tracking-wider uppercase transition-colors duration-150',
                      isActive
                        ? 'border border-[#B9A16A]/45 bg-[#183629] text-[#B9A16A]'
                        : 'text-[#FAF7EF]/75 hover:bg-[#183629]/60 hover:text-[#FAF7EF]'
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#B9A16A]/20 pt-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/user_avatar_maya.jpg"
              alt={displayName}
              className="h-10 w-10 rounded-full border border-[#B9A16A]/50 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#FAF7EF]">{displayName}</p>
              <p className="truncate text-[11px] text-[#FAF7EF]/65">
                {authStatus === 'authenticated'
                  ? authUser?.email || 'Active Plan'
                  : 'Guest Preview'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#B9A16A]/35 bg-[#183629] px-2.5 py-1.5 text-[11px] font-medium text-[#FAF7EF] transition hover:border-[#B9A16A]"
            >
              <Languages className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
              <span>{language === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
            </button>

            {authStatus === 'authenticated' ? (
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/sign-in');
                }}
                aria-label="Sign Out"
                className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-medium text-[#FAF7EF]/75 transition hover:bg-[#183629] hover:text-[#FAF7EF]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <Link
                to="/sign-in"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B9A16A] hover:underline"
              >
                <span>Sign In</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Editorial Workspace */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {!isOnline && (
          <div
            role="status"
            className="no-print border-b border-[#B9A16A] bg-[#F7EEDB] px-4 py-2 text-center text-xs font-medium text-[#4C3B16]"
          >
            <span className="inline-flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              Offline mode detected — local browser camera tracking stays active, while server sync,
              charts, and PDF export pause until reconnected.
            </span>
          </div>
        )}

        {/* Forest-Green Editorial Header Band with Top & Bottom Branch Framing */}
        <header className="no-print relative overflow-x-clip border-b border-[#B9A16A]/25 bg-[#10271D] px-4 py-6 pb-8 text-[#FAF7EF] sm:px-8 sm:pb-9">
          <img
            src="/images/tree-branch-right.png"
            alt=""
            aria-hidden="true"
            decoding="async"
            draggable={false}
            className="branch-leaf-sway pointer-events-none absolute -top-5 -right-8 z-[5] w-48 object-contain opacity-65 select-none sm:w-64"
          />
          <div className="relative z-20 mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4">
            <div className="flex items-start gap-3">
              <Link
                to="/"
                className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B9A16A]/50 bg-[#183629] text-[#B9A16A] lg:hidden"
                aria-label="SanaMotion AI Home"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  eco
                </span>
              </Link>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.22em] text-[#B9A16A] uppercase">
                  {eyebrow}
                </p>
                <h1 className="font-editorial mt-1 text-2xl font-semibold text-[#FAF7EF] sm:text-3xl">
                  {title}
                </h1>
                {subtitle && <p className="mt-0.5 text-xs text-[#FAF7EF]/75">{subtitle}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#B9A16A]/35 bg-[#183629] px-3 py-1.5 text-xs font-medium text-[#FAF7EF] transition hover:border-[#B9A16A] lg:hidden"
              >
                <Languages className="h-3.5 w-3.5 text-[#B9A16A]" aria-hidden="true" />
                <span>{language === 'en' ? 'தமிழ்' : 'EN'}</span>
              </button>
              {headerActions}
            </div>
          </div>

          <TreeBranchDivider
            position="right"
            variant="twig"
            placement="bottom-boundary"
            className="z-[5] translate-y-[64%] opacity-90"
          />
        </header>

        <main
          id="main-content"
          className={cn(
            'relative z-10 mx-auto flex w-full flex-1 flex-col gap-6 p-4 pt-8 sm:p-8 sm:pt-10',
            maxWidthClass
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#B9A16A]/25 bg-[#10271D] px-2 py-1.5 text-[#FAF7EF] lg:hidden"
        aria-label="Mobile navigation"
      >
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-[#B9A16A]' : 'text-[#FAF7EF]/70'
                )
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
