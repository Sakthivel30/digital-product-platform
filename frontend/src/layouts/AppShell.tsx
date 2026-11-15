import { Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PageLoader } from '../components/ui/Feedback';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../utils/cn';
import { initials } from '../utils/format';

export interface ShellNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface AppShellProps {
  navItems: ShellNavItem[];
  workspaceLabel: string;
  children: ReactNode;
}

export function AppShell({ navItems, workspaceLabel, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Link to="/" className="rounded-xl" aria-label="PageVault storefront">
          <BrandLogo />
        </Link>
      </div>

      <div className="px-5 pb-4 pt-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-800 ring-1 ring-inset ring-brand-200">
          {workspaceLabel}
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label={`${workspaceLabel} navigation`}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'bg-brand-50 text-brand-900 ring-1 ring-inset ring-brand-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn('size-[18px]', isActive ? 'text-brand-700' : 'text-slate-400 group-hover:text-slate-600')}
                  aria-hidden="true"
                />
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <Link
          to="/products"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to storefront
        </Link>

        <div className="mt-2 rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-950 text-xs font-bold text-brand-300">
              {initials(user?.name ?? 'U')}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">{user?.name}</p>
              <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-slate-200 bg-white lg:block">
        {sidebarContent}
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link to="/" className="rounded-xl" aria-label="PageVault storefront">
          <BrandLogo />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          />
          <div className="relative h-full w-[85%] max-w-xs border-r border-slate-200 bg-white shadow-2xl animate-fade-in">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close navigation menu"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-72">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <Suspense
            fallback={
              <div className="min-h-[50vh]">
                <PageLoader />
              </div>
            }
          >
            {children}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
