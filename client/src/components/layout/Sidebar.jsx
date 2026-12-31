import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  FolderKanban,
  LayoutDashboard,
  PlusSquare,
  Receipt,
  Users,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { useUIStore } from '../../stores/useUIStore';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/dashboards', label: 'Saved Dashboards', icon: FolderKanban },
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
  const { user } = useAuthStore();
  const { sidebarOpen, setSidebarOpen, mobileMenuOpen, closeMobileMenu } =
    useUIStore();
  const location = useLocation();

  const visibleItems = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const navContent = (isMobile = false) => {
    const expanded = sidebarOpen || isMobile;
    return (
      <div className="flex flex-col h-full bg-slate-900 text-slate-100 border-r border-slate-800">
        <div className="h-14 flex items-center justify-between px-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0 shadow-xs">
              <BarChart3 className="w-4 h-4 text-white" />
            </div>
            <span
              className={`font-semibold text-sm tracking-tight whitespace-nowrap overflow-hidden transition-all duration-200 ${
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
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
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
                } py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span
                  className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${
                    expanded ? 'opacity-100 max-w-[160px]' : 'opacity-0 max-w-0'
                  }`}
                >
                  {label}
                </span>

                {!expanded && (
                  <span className="pointer-events-none fixed left-16 ml-2 px-2.5 py-1 rounded-md bg-slate-800 text-white text-xs font-medium shadow-lg border border-slate-700 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 whitespace-nowrap z-50">
                    {label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="p-3 border-t border-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-indigo-300 flex items-center justify-center text-xs font-semibold shrink-0">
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
