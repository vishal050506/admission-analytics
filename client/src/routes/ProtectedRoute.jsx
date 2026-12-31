import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../stores/useAuthStore';
import Spinner from '../components/ui/Spinner';
import { Card, CardContent } from '../components/ui/Card';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-xs font-medium text-slate-500">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && (!user || !allowedRoles.includes(user.role))) {
    return (
      <div className="max-w-md mx-auto mt-16">
        <Card>
          <CardContent className="flex flex-col items-center text-center py-8">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Access Restricted
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Your role ({user?.role}) does not have permission to view this page.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}
