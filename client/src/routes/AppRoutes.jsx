import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import SavedDashboardsPage from '../pages/dashboard/SavedDashboardsPage';
import DashboardDetailPage from '../pages/dashboard/DashboardDetailPage';
import ChartBuilderPage from '../pages/analytics/ChartBuilderPage';
import LeadsPage from '../pages/records/LeadsPage';
import InvoicesPage from '../pages/records/InvoicesPage';
import UsersPage from '../pages/users/UsersPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dashboards" element={<SavedDashboardsPage />} />
          <Route path="/dashboards/:id" element={<DashboardDetailPage />} />
          <Route path="/builder" element={<ChartBuilderPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/invoices" element={<InvoicesPage />} />

          <Route element={<ProtectedRoute allowedRoles={['admin', 'manager']} />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
