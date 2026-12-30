import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Film,
  Inbox,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/features/auth/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox, end: false },
  { to: '/admin/portfolio', label: 'Portfolio', icon: Film, end: false },
  { to: '/admin/reels', label: 'Instagram Reels', icon: Sparkles, end: false },
  { to: '/admin/services', label: 'Services', icon: Briefcase, end: false },
  { to: '/admin/settings', label: 'Settings', icon: Settings, end: false },
];

export function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-[#F7F3EE] text-[#080808]">
      <aside className="w-full md:w-60 shrink-0 bg-[#080808] text-white flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <BrandLogo size="sm" inverted />
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#FE2806]">
            Admin
          </span>
        </div>

        <nav className="flex md:flex-col overflow-x-auto md:overflow-visible p-2 gap-1 flex-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#FE2806] text-white'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden md:block border-t border-white/10 p-4 space-y-3">
          <div className="truncate text-xs text-white/60">{user?.email}</div>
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

      <main className="flex-1 min-w-0 p-5 sm:p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
