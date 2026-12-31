import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BarChart3 } from 'lucide-react';
import { authService } from '../../services/auth.service';
import { useAuthStore } from '../../stores/useAuthStore';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';

export default function LoginPage() {
  const { isAuthenticated, setUser } = useAuthStore();
  const navigate = useNavigate();
  const redirectTo = '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.login({ email, password });
      setUser(res.data.user, res.data.csrfToken);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-11 h-11 rounded-xl bg-[#0B0F19] border border-slate-800 shadow-xs flex items-center justify-center mb-3">
            <BarChart3 className="w-5 h-5 text-sky-400" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Sign in to Admissions BI
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Role-based admission &amp; revenue analytics
          </p>
        </div>

        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <Input
                id="email"
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="admin@admissions.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Input
                id="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <Button
                type="submit"
                disabled={submitting}
                className="w-full"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
