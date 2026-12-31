import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  PlusSquare,
  Receipt,
  Users,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useUIStore } from '../../stores/useUIStore';
import { authService } from '../../services/auth.service';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/dashboards', label: 'Custom Dashboards', icon: FolderKanban },
  { to: '/builder', label: 'Chart Builder', icon: PlusSquare },
  { to: '/leads', label: 'Leads', icon: UserCheck },
  { to: '/invoices', label: 'Invoices', icon: Receipt },
  {
    to: '/users',
    label: 'Users',
    icon: Users,
    roles: ['admin', 'manager'],
  },
];

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export default function Sidebar() {
  const { user, clearAuth } = useAuthStore();
  const { sidebarOpen, setSidebarOpen, mobileMenuOpen, closeMobileMenu } =
    useUIStore();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local auth even if cookie already expired
    } finally {
      queryClient.clear();
      closeMobileMenu();
      navigate('/login', { replace: true, state: null });
      queueMicrotask(() => clearAuth());
    }
  };

  const visibleItems = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const navContent = (isMobile = false) => {
    const expanded = sidebarOpen || isMobile;
    return (
      <div className="flex flex-col h-full bg-[#0B0F19] text-slate-100 border-r border-slate-800/80">
        <div className="h-14 flex items-center justify-between px-4 border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/25 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-sky-400" />
            </div>
            <span
              className={`font-semibold text-sm tracking-tight text-slate-100 whitespace-nowrap overflow-hidden transition-all duration-200 ${
                expanded ? 'opacity-100 max-w-[140px]' : 'opacity-0 max-w-0'
              }`}
            >
              Admissions BI
            </span>
          </div>

          {isMobile && (
            <button
              type="button"
              onClick={closeMobileMenu}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto overflow-x-hidden">
          {visibleItems.map(({ to, label, icon: Icon }) => {
            const active =
              location.pathname === to || location.pathname.startsWith(`${to}/`);
            return (
              <Link
                key={to}
                to={to}
                onClick={isMobile ? closeMobileMenu : undefined}
                className={`group relative flex items-center ${
                  expanded ? 'gap-3 px-3' : 'justify-center px-2'
                } py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border ${
                  active
                    ? 'bg-white/10 text-white border-white/10 shadow-xs'
                    : 'text-slate-400 border-transparent hover:bg-white/5 hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    active ? 'text-sky-400' : ''
                  }`}
                />
                <span
                  className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${
                    expanded ? 'opacity-100 max-w-[160px]' : 'opacity-0 max-w-0'
                  }`}
                >
                  {label}
                </span>

                {!expanded && (
                  <span className="pointer-events-none fixed left-16 ml-2 px-2.5 py-1 rounded-md bg-[#131926] text-slate-100 text-xs font-medium shadow-lg border border-slate-700/80 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 whitespace-nowrap z-50">
                    {label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="p-2.5 border-t border-slate-800/80 space-y-2">
            <div className="px-1.5 py-1 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-400/25 text-sky-300 flex items-center justify-center text-xs font-semibold shrink-0">
                {getInitials(user.name)}
              </div>
              <div
                className={`min-w-0 overflow-hidden transition-all duration-200 ${
                  expanded ? 'opacity-100 max-w-[150px]' : 'opacity-0 max-w-0'
                }`}
              >
                <p className="text-xs font-medium text-slate-200 truncate">
                  {user.name}
                </p>
                <p className="text-[11px] capitalize text-slate-400 truncate">
                  {user.role}
                  {user.teamName ? ` · ${user.teamName}` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className={`group relative w-full flex items-center ${
                expanded ? 'gap-3 px-3' : 'justify-center px-2'
              } py-2 rounded-lg text-sm font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span
                className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${
                  expanded ? 'opacity-100 max-w-[150px]' : 'opacity-0 max-w-0'
                }`}
              >
                Sign Out
              </span>
              {!expanded && (
                <span className="pointer-events-none fixed left-16 ml-2 px-2.5 py-1 rounded-md bg-[#131926] text-rose-300 text-xs font-medium shadow-lg border border-slate-700/80 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 whitespace-nowrap z-50">
                  Sign Out
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        onMouseEnter={() => setSidebarOpen(true)}
        onMouseLeave={() => setSidebarOpen(false)}
        className={`hidden lg:block h-full shrink-0 transition-[width] duration-300 ease-in-out ${
          sidebarOpen ? 'w-60' : 'w-16'
        }`}
      >
        {navContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
