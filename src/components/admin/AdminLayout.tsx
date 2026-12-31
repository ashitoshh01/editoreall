import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Film,
  Kanban,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/features/auth/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/enquiries', label: 'Clients & Pipeline', icon: Kanban, end: false },
  { to: '/admin/enquiries?stage=completed', label: 'Completed', icon: CheckCircle2, end: false },
  { to: '/admin/portfolio', label: 'Portfolio', icon: Film, end: false },
  { to: '/admin/reels', label: 'Reels', icon: Sparkles, end: false },
  { to: '/admin/services', label: 'Services', icon: Briefcase, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const { adminEmail, dbConfigured, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isCompletedView =
    location.pathname === '/admin/enquiries' &&
    new URLSearchParams(location.search).get('stage') === 'completed';

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-[#F7F3EE] text-[#080808]">
      <aside className="w-full md:w-64 shrink-0 bg-[#080808] text-white flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" inverted />
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FE2806]">
              Studio
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="md:hidden inline-flex items-center gap-1 text-xs font-medium text-white/75 hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-1"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit</span>
          </button>
        </div>

        <nav className="flex md:flex-col overflow-x-auto md:overflow-visible p-2.5 gap-1 flex-1 no-scrollbar">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isQueryLink = item.to.includes('?');
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => {
                  const active = isQueryLink
                    ? isCompletedView
                    : item.to === '/admin/enquiries'
                      ? isActive && !isCompletedView
                      : isActive;
                  return `flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#FE2806] text-white'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`;
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden md:block border-t border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-white/60">
              <span
                className={`h-2 w-2 rounded-full ${dbConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`}
              />
              {dbConfigured ? 'Database live' : 'DB setup needed'}
            </span>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-white/70 hover:text-[#FE2806] transition-colors"
            >
              <span>Site</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
          <div className="truncate text-xs text-white/55">{adminEmail}</div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 text-xs font-medium text-white/80 hover:text-[#FE2806] cursor-pointer bg-transparent border-0 p-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-7 lg:p-8 overflow-y-auto">
        {!dbConfigured && (
          <div className="mb-6 border-l-4 border-amber-500 bg-white px-4 py-3.5 text-xs sm:text-sm text-[#080808]">
            <strong className="font-semibold">Connect Firestore to store &amp; manage clients:</strong>{' '}
            Go to Firebase Console → Project Settings → Service accounts → Generate new private key,
            then paste the JSON into{' '}
            <code className="bg-black/5 px-1 py-0.5">FIREBASE_SERVICE_ACCOUNT_JSON</code> in Vercel
            Environment Variables (and redeploy). Enquiries sent meanwhile still arrive via Resend
            email.
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
