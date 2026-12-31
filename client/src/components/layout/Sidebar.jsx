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

export default function Sidebar() {
  const { user } = useAuthStore();
  const { sidebarOpen, mobileMenuOpen, closeMobileMenu } = useUIStore();
  const location = useLocation();

  const visibleItems = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const navContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 border-r border-slate-800">
      <div className="h-14 flex items-center justify-between px-4 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          {(sidebarOpen || isMobile) && (
            <span className="font-semibold text-sm tracking-tight truncate">
              Admissions BI
            </span>
          )}
        </div>

        {isMobile && (
          <button
            type="button"
            onClick={closeMobileMenu}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
        {visibleItems.map(({ to, label, icon: Icon }) => {
          const active =
            location.pathname === to || location.pathname.startsWith(`${to}/`);
          return (
            <Link
              key={to}
              to={to}
              onClick={isMobile ? closeMobileMenu : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
              title={!sidebarOpen && !isMobile ? label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(sidebarOpen || isMobile) && (
                <span className="truncate">{label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {(sidebarOpen || isMobile) && user && (
        <div className="p-3 border-t border-slate-800 text-xs text-slate-400">
          <p className="font-medium text-slate-200 truncate">{user.name}</p>
          <p className="capitalize text-slate-400 truncate">
            {user.role}
            {user.teamName ? ` · ${user.teamName}` : ''}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block h-full shrink-0 transition-all duration-200 ${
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
