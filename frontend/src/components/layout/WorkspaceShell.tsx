import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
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
  language: UiLanguage;
  onToggleLanguage: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
}

export function WorkspaceShell({
  title,
  subtitle,
  language,
  onToggleLanguage,
  headerActions,
  children,
  maxWidthClass = 'max-w-7xl',
}: WorkspaceShellProps) {
  const navigate = useNavigate();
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
    <div className="flex min-h-screen flex-col bg-[#F7F8F5] text-[#202824] lg:flex-row">
      {/* Persistent Desktop Sidebar */}
      <aside className="no-print hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-[#DCE5DE] bg-[#FFFFFF] p-6 lg:flex">
        <div className="flex flex-col gap-8">
          <Link to="/" className="flex items-center gap-2.5 px-1">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#315C47] text-white">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                accessibility_new
              </span>
            </span>
            <span className="font-title text-base font-semibold text-[#202824]">SanaMotion AI</span>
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
                      'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150',
                      isActive
                        ? 'bg-[#DCE7DC] text-[#1B382A]'
                        : 'text-[#58605B] hover:bg-[#EFEFEB] hover:text-[#202824]'
                    )
                  }
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#DCE5DE] pt-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/user_avatar_maya.jpg"
              alt={displayName}
              className="h-10 w-10 rounded-full border border-[#DCE5DE] object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#202824]">{displayName}</p>
              <p className="truncate text-xs text-[#58605B]">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DE] bg-[#F7F8F5] px-2.5 py-1.5 text-xs font-medium text-[#202824] transition hover:bg-[#EFEFEB]"
            >
              <Languages className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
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
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[#58605B] transition hover:bg-[#EFEFEB] hover:text-[#202824]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <Link
                to="/sign-in"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#315C47] hover:underline"
              >
                <span>Sign In</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {!isOnline && (
          <div
            role="status"
            className="no-print border-b border-[#E9B45B] bg-[#FBF1DE] px-4 py-2 text-center text-xs font-medium text-[#5C4011]"
          >
            <span className="inline-flex items-center gap-2">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              Offline mode detected — local browser camera tracking stays active, while server sync,
              charts, and PDF export pause until reconnected.
            </span>
          </div>
        )}

        <header className="no-print flex min-h-16 flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DE] bg-[#FFFFFF] px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#315C47] text-white lg:hidden"
              aria-label="SanaMotion AI Home"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                accessibility_new
              </span>
            </Link>
            <div>
              <h1 className="font-headline text-xl font-semibold text-[#202824]">{title}</h1>
              {subtitle && <p className="text-xs text-[#58605B]">{subtitle}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5DE] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#202824] transition hover:bg-[#EFEFEB] lg:hidden"
            >
              <Languages className="h-3.5 w-3.5 text-[#315C47]" aria-hidden="true" />
              <span>{language === 'en' ? 'தமிழ்' : 'EN'}</span>
            </button>
            {headerActions}
          </div>
        </header>

        <main
          id="main-content"
          className={cn('mx-auto flex w-full flex-1 flex-col gap-6 p-4 sm:p-8', maxWidthClass)}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[#DCE5DE] bg-[#FFFFFF] px-2 py-1.5 lg:hidden"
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
                  isActive ? 'text-[#315C47]' : 'text-[#58605B]'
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
