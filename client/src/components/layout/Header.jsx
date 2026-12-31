import { Clock, Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { useUIStore } from '../../stores/useUIStore';
import Badge from '../ui/Badge';

const ROUTE_TITLES = [
  { prefix: '/dashboards', label: 'Custom Dashboards' },
  { prefix: '/dashboard', label: 'Dashboard' },
  { prefix: '/builder', label: 'Chart Builder' },
  { prefix: '/leads', label: 'Leads' },
  { prefix: '/invoices', label: 'Invoices' },
  { prefix: '/users', label: 'Users & Teams' },
];

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export default function Header() {
  const { user } = useAuthStore();
  const { setMobileMenuOpen } = useUIStore();
  const location = useLocation();

  const currentSection =
    ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix))?.label ||
    'Overview';

  return (
    <header className="h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="font-medium text-slate-400 hidden sm:inline">
            Admissions BI
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="font-semibold text-slate-800 truncate">
            {currentSection}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <span
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/80 text-[11px] font-medium text-slate-500"
          title="Business calendar: Asia/Kolkata timezone, 7 PM daily cutoff, 25th month close"
        >
          <Clock className="w-3 h-3 text-sky-600" />
          IST · Month closes 25th
        </span>

        {user && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center text-[10px] font-semibold shrink-0">
              {getInitials(user.name)}
            </span>
            <span className="text-xs font-medium text-slate-700 hidden md:inline max-w-[160px] truncate">
              {user.name}
            </span>
            {user.teamName && (
              <Badge variant="default" className="hidden lg:inline-flex">
                {user.teamName}
              </Badge>
            )}
            <Badge variant="info" className="capitalize">
              {user.role}
            </Badge>
          </div>
        )}
      </div>
    </header>
  );
}
