import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../stores/useAuthStore';
import { useUIStore } from '../../stores/useUIStore';
import { authService } from '../../services/auth.service';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

export default function Header() {
  const { user, clearAuth } = useAuthStore();
  const { sidebarOpen, toggleSidebar, setMobileMenuOpen } = useUIStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local auth even if cookie already expired
    } finally {
      queryClient.clear();
      navigate('/login', { replace: true, state: null });
      queueMicrotask(() => clearAuth());
    }
  };

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={toggleSidebar}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="w-4 h-4" />
          ) : (
            <PanelLeftOpen className="w-4 h-4" />
          )}
        </button>

        <span className="text-sm font-medium text-slate-600 hidden sm:inline">
          Admission Analytics &amp; Dashboard Builder
        </span>
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-700 hidden sm:inline">
              {user.email}
            </span>
            {user.teamName && (
              <Badge variant="default" className="hidden md:inline-flex">
                {user.teamName}
              </Badge>
            )}
            <Badge variant="info" className="capitalize">
              {user.role}
            </Badge>
          </div>
        )}
        <Button variant="ghost" size="sm" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
