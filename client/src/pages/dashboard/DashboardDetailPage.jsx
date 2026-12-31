import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, LayoutGrid, Plus, Share2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DashboardFilters from '../../components/filters/DashboardFilters';
import DashboardGrid from '../../components/dashboard/DashboardGrid';
import ShareDashboardModal from '../../components/dashboard/ShareDashboardModal';
import DrillDownModal from '../../components/charts/DrillDownModal';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { Card, CardContent } from '../../components/ui/Card';
import { dashboardService } from '../../services/dashboard.service';
import { useAuthStore } from '../../stores/useAuthStore';

const INITIAL_FILTERS = {
  startDate: '',
  endDate: '',
  ownerId: '',
};

export default function DashboardDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [drillConfig, setDrillConfig] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const dashboardQ = useQuery({
    queryKey: ['dashboards', id],
    queryFn: () => dashboardService.getById(id),
    enabled: Boolean(id),
  });

  const updateChartsMutation = useMutation({
    mutationFn: (charts) => dashboardService.update(id, { charts }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
    },
  });

  if (dashboardQ.isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner size="lg" />
      </div>
    );
  }

  if (dashboardQ.isError || !dashboardQ.data?.data?.dashboard) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-sm font-medium text-rose-600">
            {dashboardQ.error?.message || 'Unable to load dashboard'}
          </p>
          <Link to="/dashboards" className="inline-block mt-4">
            <Button variant="secondary" size="sm">
              Back to Saved Dashboards
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const dashboard = dashboardQ.data.data.dashboard;
  const creatorId = dashboard.createdBy?._id || dashboard.createdBy;
  const canEdit = user?.role === 'admin' || creatorId === user?.id;

  const handleEditWidget = (widget) => {
    navigate(`/builder?dashboardId=${id}&widgetId=${widget.widgetId}`);
  };

  const handleDeleteWidget = (widgetId) => {
    const remaining = (dashboard.charts || []).filter(
      (c) => c.widgetId !== widgetId
    );
    updateChartsMutation.mutate(remaining);
  };

  const resolveWidgetDimension = (widget) => {
    if (widget.dimension) return widget.dimension;
    const map = {
      leads_by_status: 'status',
      leads_by_counsellor: 'counsellor',
      leads_by_source: 'source',
      leads_by_program: 'program',
      leads_over_time: 'businessMonth',
      revenue_by_counsellor: 'counsellor',
      revenue_by_program: 'program',
      revenue_over_time: 'businessMonth',
    };
    return map[widget.metric] || null;
  };

  const handleWidgetItemClick = (widget, item, mergedFilters) => {
    if (widget.drillDownConfig?.enabled === false) return;
    const dim = resolveWidgetDimension(widget);
    if (!dim) return;

    setDrillConfig({
      title: widget.title,
      dataSource: widget.dataSource,
      metric: widget.metric,
      dimension: dim,
      secondaryDimension: widget.drillDownConfig?.secondaryDimension ?? undefined,
      clickedKey: item.key ?? item.label,
      clickedLabel: item.label,
      filters: mergedFilters,
    });
  };

  return (
    <div>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2.5">
            <span>{dashboard.name}</span>
            <Badge
              variant={dashboard.visibility === 'team' ? 'info' : 'default'}
              className="capitalize"
            >
              {dashboard.visibility}
            </Badge>
          </span>
        }
        description={
          canEdit
            ? 'Drag widgets by the grip icon or resize corners to rearrange. Layout saves automatically.'
            : `Shared dashboard created by ${dashboard.createdBy?.name || 'team member'}`
        }
        actions={
          <div className="flex items-center gap-2">
            <Link to="/dashboards">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="w-3.5 h-3.5" />
                All Dashboards
              </Button>
            </Link>
            {canEdit && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShareOpen(true)}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </Button>
                <Link to={`/builder?dashboardId=${id}`}>
                  <Button size="sm">
                    <Plus className="w-3.5 h-3.5" />
                    Add Chart
                  </Button>
                </Link>
              </>
            )}
          </div>
        }
      />

      <DashboardFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {updateChartsMutation.isPending && (
        <p className="text-xs text-indigo-600 mb-3">Saving layout...</p>
      )}

      {(dashboard.charts || []).length === 0 ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={LayoutGrid}
              title="This dashboard has no charts yet"
              description="Add your first no-code chart to start visualizing admission metrics."
              action={
                canEdit ? (
                  <Link to={`/builder?dashboardId=${id}`}>
                    <Button>Add First Chart</Button>
                  </Link>
                ) : null
              }
            />
          </CardContent>
        </Card>
      ) : (
        <DashboardGrid
          charts={dashboard.charts}
          globalFilters={filters}
          canEdit={canEdit}
          onLayoutCommit={(updatedCharts) =>
            updateChartsMutation.mutate(updatedCharts)
          }
          onEditWidget={handleEditWidget}
          onDeleteWidget={handleDeleteWidget}
          onItemClick={handleWidgetItemClick}
        />
      )}

      <DrillDownModal
        isOpen={Boolean(drillConfig)}
        onClose={() => setDrillConfig(null)}
        config={drillConfig}
      />

      <ShareDashboardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        dashboard={dashboard}
      />
    </div>
  );
}
