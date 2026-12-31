import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  FolderKanban,
  LayoutGrid,
  Lock,
  Plus,
  Trash2,
  Users as UsersIcon,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import Spinner from '../../components/ui/Spinner';
import { dashboardService } from '../../services/dashboard.service';
import { useAuthStore } from '../../stores/useAuthStore';

export default function SavedDashboardsPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [showCreate, setShowCreate] = useState(false);

  const dashboardsQ = useQuery({
    queryKey: ['dashboards'],
    queryFn: dashboardService.list,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => dashboardService.create(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      setName('');
      setShowCreate(false);
      navigate(`/dashboards/${res.data.dashboard._id}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => dashboardService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
    },
  });

  const dashboards = dashboardsQ.data?.data?.dashboards || [];
  const canShare = user?.role === 'admin' || user?.role === 'manager';

  const myDashboards = dashboards.filter(
    (d) => (d.createdBy?._id || d.createdBy) === user?.id
  );
  const sharedDashboards = dashboards.filter(
    (d) => (d.createdBy?._id || d.createdBy) !== user?.id
  );

  return (
    <div>
      <PageHeader
        title="Saved Dashboards"
        description="Open, manage, and organize your custom analytics dashboards."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setShowCreate((prev) => !prev)}
            >
              <Plus className="w-4 h-4" />
              New Dashboard
            </Button>
            <Link to="/builder">
              <Button>
                <Plus className="w-4 h-4" />
                Create Chart
              </Button>
            </Link>
          </div>
        }
      />

      {showCreate && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create Dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                createMutation.mutate({ name: name.trim(), visibility });
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <Input
                id="new-dash-name"
                label="Dashboard Name"
                placeholder="e.g. Counsellor Weekly Board"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Select
                id="new-dash-visibility"
                label="Visibility"
                placeholder={null}
                options={
                  canShare
                    ? [
                        { value: 'private', label: 'Private (Only Me)' },
                        { value: 'team', label: 'Team Shared' },
                      ]
                    : [{ value: 'private', label: 'Private (Only Me)' }]
                }
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
              />
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create & Open'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {dashboardsQ.isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : dashboards.length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={FolderKanban}
              title="No saved dashboards yet"
              description="Create a dashboard or build a custom chart to get started."
              action={
                <Link to="/builder">
                  <Button>Build Your First Chart</Button>
                </Link>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          <div>
            <h2 className="text-sm font-semibold text-slate-700 mb-3">
              My Dashboards ({myDashboards.length})
            </h2>
            {myDashboards.length === 0 ? (
              <p className="text-xs text-slate-500">
                You haven&apos;t created any dashboards yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {myDashboards.map((dash) => {
                  const chartCount = dash.charts?.length || 0;
                  return (
                    <Card
                      key={dash._id}
                      className="group flex flex-col justify-between cursor-pointer transition-all duration-200 hover:border-sky-300 hover:shadow-md hover:-translate-y-0.5"
                    >
                      <div
                        onClick={() => navigate(`/dashboards/${dash._id}`)}
                        className="flex-1 flex flex-col justify-between"
                      >
                        <CardHeader className="flex flex-row items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 group-hover:bg-sky-100/80 transition-colors">
                              <LayoutGrid className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <CardTitle className="truncate group-hover:text-sky-700 transition-colors">
                                {dash.name}
                              </CardTitle>
                              <CardDescription>
                                {chartCount}{' '}
                                {chartCount === 1 ? 'widget' : 'widgets'} · Owner
                              </CardDescription>
                            </div>
                          </div>
                          <Badge
                            variant={dash.visibility === 'team' ? 'info' : 'default'}
                            className="capitalize shrink-0 gap-1"
                          >
                            {dash.visibility === 'team' ? (
                              <UsersIcon className="w-3 h-3" />
                            ) : (
                              <Lock className="w-3 h-3" />
                            )}
                            {dash.visibility}
                          </Badge>
                        </CardHeader>

                        <CardContent className="pt-3 space-y-4">
                          {chartCount > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {dash.charts.slice(0, 3).map((c) => (
                                <span
                                  key={c.widgetId}
                                  className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium max-w-full break-words"
                                >
                                  {c.chartType.toUpperCase()} · {c.title}
                                </span>
                              ))}
                              {chartCount > 3 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[11px]">
                                  +{chartCount - 3} more
                                </span>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">
                              No charts added yet
                            </p>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 group-hover:text-sky-700">
                              Open dashboard
                              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                            </span>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteMutation.mutate(dash._id);
                              }}
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              aria-label="Delete dashboard"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </CardContent>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {sharedDashboards.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-3">
                Shared With Me ({sharedDashboards.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {sharedDashboards.map((dash) => {
                  const chartCount = dash.charts?.length || 0;
                  return (
                    <Card
                      key={dash._id}
                      className="group flex flex-col justify-between cursor-pointer transition-all duration-200 hover:border-sky-300 hover:shadow-md hover:-translate-y-0.5"
                    >
                      <div
                        onClick={() => navigate(`/dashboards/${dash._id}`)}
                        className="flex-1 flex flex-col justify-between"
                      >
                        <CardHeader className="flex flex-row items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 group-hover:bg-sky-100/80 transition-colors">
                              <LayoutGrid className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <CardTitle className="truncate group-hover:text-sky-700 transition-colors">
                                {dash.name}
                              </CardTitle>
                              <CardDescription>
                                {chartCount}{' '}
                                {chartCount === 1 ? 'widget' : 'widgets'} · By{' '}
                                {dash.createdBy?.name || 'Team'}
                              </CardDescription>
                            </div>
                          </div>
                          <Badge variant="info" className="capitalize shrink-0 gap-1">
                            <UsersIcon className="w-3 h-3" />
                            Shared
                          </Badge>
                        </CardHeader>

                        <CardContent className="pt-3 space-y-4">
                          {chartCount > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {dash.charts.slice(0, 3).map((c) => (
                                <span
                                  key={c.widgetId}
                                  className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium max-w-full break-words"
                                >
                                  {c.chartType.toUpperCase()} · {c.title}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 group-hover:text-sky-700">
                              Open dashboard
                              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                            </span>

                            {user?.role === 'admin' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteMutation.mutate(dash._id);
                                }}
                                className="text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                aria-label="Delete dashboard"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
