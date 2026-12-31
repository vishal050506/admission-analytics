import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus, Trash2, ArrowRight } from 'lucide-react';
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myDashboards.map((dash) => (
                  <Card key={dash._id} className="flex flex-col justify-between">
                    <CardHeader className="flex flex-row items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="truncate">{dash.name}</CardTitle>
                        <CardDescription>
                          {dash.charts?.length || 0} widgets · Owner
                        </CardDescription>
                      </div>
                      <Badge
                        variant={dash.visibility === 'team' ? 'info' : 'default'}
                        className="capitalize shrink-0"
                      >
                        {dash.visibility}
                      </Badge>
                    </CardHeader>

                    <CardContent className="pt-4 flex items-center justify-between gap-2">
                      <Link to={`/dashboards/${dash._id}`}>
                        <Button variant="secondary" size="sm">
                          Open
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate(dash._id)}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {sharedDashboards.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-700 mb-3">
                Shared With Me ({sharedDashboards.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sharedDashboards.map((dash) => (
                  <Card key={dash._id} className="flex flex-col justify-between">
                    <CardHeader className="flex flex-row items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="truncate">{dash.name}</CardTitle>
                        <CardDescription>
                          {dash.charts?.length || 0} widgets · By{' '}
                          {dash.createdBy?.name || 'Team'}
                        </CardDescription>
                      </div>
                      <Badge variant="info" className="capitalize shrink-0">
                        Shared
                      </Badge>
                    </CardHeader>

                    <CardContent className="pt-4 flex items-center justify-between gap-2">
                      <Link to={`/dashboards/${dash._id}`}>
                        <Button variant="secondary" size="sm">
                          Open
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      {user?.role === 'admin' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteMutation.mutate(dash._id)}
                          className="text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
