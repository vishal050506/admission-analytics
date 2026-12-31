import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import ChartCard from '../../components/charts/ChartCard';
import ChartRenderer from '../../components/charts/ChartRenderer';
import { analyticsService } from '../../services/analytics.service';
import { dashboardService } from '../../services/dashboard.service';
import {
  CHART_TYPE_OPTIONS,
  DATA_SOURCE_OPTIONS,
  DIMENSION_OPTIONS,
  INVOICE_STATUS_OPTIONS,
  LEAD_STATUS_OPTIONS,
  METRICS_BY_SOURCE,
  getMetricValueType,
} from '../../features/analytics/chartOptions';

const METRIC_TO_DEFAULT_DIM = {
  total_leads: '',
  leads_by_status: 'status',
  leads_by_counsellor: 'counsellor',
  leads_by_source: 'source',
  leads_by_program: 'program',
  leads_over_time: 'businessMonth',
  total_revenue: '',
  revenue_by_counsellor: 'counsellor',
  revenue_by_program: 'program',
  revenue_over_time: 'businessMonth',
  refund_totals: '',
  invoice_counts: '',
};

const cleanFilters = (f) => {
  const out = {};
  if (f.startDate) out.startDate = f.startDate;
  if (f.endDate) out.endDate = f.endDate;
  if (f.status) out.status = f.status;
  if (f.source) out.source = f.source;
  if (f.program) out.program = f.program;
  return out;
};

export default function ChartBuilderPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const paramDashboardId = searchParams.get('dashboardId') || '';
  const paramWidgetId = searchParams.get('widgetId') || '';
  const isEditing = Boolean(paramDashboardId && paramWidgetId);

  const [targetDashboardId, setTargetDashboardId] = useState(paramDashboardId);
  const [title, setTitle] = useState('New Analytics Chart');
  const [dataSource, setDataSource] = useState('leads');
  const [chartType, setChartType] = useState('bar');
  const [metric, setMetric] = useState('leads_by_source');
  const [dimension, setDimension] = useState('source');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    status: '',
    source: '',
    program: '',
  });
  const [drillEnabled, setDrillEnabled] = useState(true);
  const [secondaryDimension, setSecondaryDimension] = useState('');
  const [saveError, setSaveError] = useState('');

  const dashboardsQ = useQuery({
    queryKey: ['dashboards'],
    queryFn: dashboardService.list,
  });

  const programsQ = useQuery({
    queryKey: ['analytics', 'distinct-programs'],
    queryFn: () =>
      analyticsService.query({
        dataSource: 'leads',
        chartType: 'bar',
        metric: 'leads_by_program',
        filters: {},
      }),
    staleTime: 5 * 60 * 1000,
  });

  const programOptions = (programsQ.data?.data?.series || [])
    .filter((item) => item.label && item.label !== 'Unknown')
    .map((item) => ({ value: item.label, label: item.label }));

  const dashboards = dashboardsQ.data?.data?.dashboards || [];

  useEffect(() => {
    if (!targetDashboardId && dashboards.length > 0) {
      setTargetDashboardId(dashboards[0]._id);
    }
  }, [targetDashboardId, dashboards]);

  const existingDashQ = useQuery({
    queryKey: ['dashboards', targetDashboardId],
    queryFn: () => dashboardService.getById(targetDashboardId),
    enabled: Boolean(targetDashboardId),
  });

  useEffect(() => {
    if (isEditing && existingDashQ.data?.data?.dashboard) {
      const widget = existingDashQ.data.data.dashboard.charts.find(
        (c) => c.widgetId === paramWidgetId
      );
      if (widget) {
        setTitle(widget.title);
        setDataSource(widget.dataSource);
        setChartType(widget.chartType);
        setMetric(widget.metric);
        setDimension(widget.dimension || '');
        setFilters({
          startDate: widget.filters?.startDate || '',
          endDate: widget.filters?.endDate || '',
          status: widget.filters?.status || '',
          source: widget.filters?.source || '',
          program: widget.filters?.program || '',
        });
        setDrillEnabled(widget.drillDownConfig?.enabled ?? true);
        setSecondaryDimension(widget.drillDownConfig?.secondaryDimension || '');
      }
    }
  }, [isEditing, paramWidgetId, existingDashQ.data]);

  const handleDataSourceChange = (nextSource) => {
    setDataSource(nextSource);
    const defaultMetric =
      nextSource === 'leads' ? 'leads_by_source' : 'revenue_by_program';
    setMetric(defaultMetric);
    setDimension(
      chartType === 'kpi' ? '' : METRIC_TO_DEFAULT_DIM[defaultMetric] || 'program'
    );
    setFilters((prev) => ({ ...prev, status: '' }));
  };

  const handleMetricChange = (nextMetric) => {
    setMetric(nextMetric);
    if (chartType === 'kpi') {
      setDimension('');
      return;
    }
    const mappedDim = METRIC_TO_DEFAULT_DIM[nextMetric];
    if (mappedDim) {
      setDimension(mappedDim);
    } else if (!dimension) {
      setDimension(chartType === 'line' ? 'businessMonth' : 'source');
    }
  };

  const handleChartTypeChange = (nextType) => {
    setChartType(nextType);
    if (nextType === 'kpi') {
      setDimension('');
    } else if (!dimension && !METRIC_TO_DEFAULT_DIM[metric]) {
      setDimension(nextType === 'line' ? 'businessMonth' : 'source');
    }
  };

  const previewPayload = useMemo(
    () => ({
      dataSource,
      chartType,
      metric,
      dimension: dimension || null,
      filters: cleanFilters(filters),
    }),
    [dataSource, chartType, metric, dimension, filters]
  );

  const previewQ = useQuery({
    queryKey: ['analytics', 'builder-preview', previewPayload],
    queryFn: () => analyticsService.query(previewPayload),
    staleTime: 15 * 1000,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!targetDashboardId) {
        throw new Error('Please select a target dashboard first');
      }

      const widgetPayload = {
        widgetId: isEditing ? paramWidgetId : `w_${Date.now()}`,
        title: title.trim() || 'Untitled Chart',
        dataSource,
        chartType,
        metric,
        dimension: dimension || null,
        filters: cleanFilters(filters),
        drillDownConfig: {
          enabled: drillEnabled,
          secondaryDimension: secondaryDimension || null,
        },
        layout: {
          x: 0,
          y: 0,
          w: chartType === 'kpi' ? 4 : 6,
          h: chartType === 'kpi' ? 3 : 4,
        },
      };

      const currentDash = existingDashQ.data?.data?.dashboard;
      const existingCharts = currentDash?.charts || [];
      const nextCharts = isEditing
        ? existingCharts.map((c) =>
            c.widgetId === paramWidgetId ? { ...c, ...widgetPayload, layout: c.layout } : c
          )
        : [...existingCharts, widgetPayload];

      const res = await dashboardService.update(targetDashboardId, {
        charts: nextCharts,
      });
      return res.data.dashboard;
    },
    onSuccess: (dashboard) => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      queryClient.invalidateQueries({ queryKey: ['dashboards', dashboard._id] });
      navigate(`/dashboards/${dashboard._id}`);
    },
    onError: (err) => {
      setSaveError(err.message || 'Failed to save chart');
    },
  });

  const metricOptions = METRICS_BY_SOURCE[dataSource] || [];
  const statusOptions =
    dataSource === 'leads' ? LEAD_STATUS_OPTIONS : INVOICE_STATUS_OPTIONS;
  const valueType = getMetricValueType(dataSource, metric);
  const previewSeries = previewQ.data?.data?.series || [];
  const previewTotal = previewQ.data?.data?.total ?? 0;

  return (
    <div>
      <PageHeader
        title={isEditing ? 'Edit Report' : 'Custom Chart Builder'}
        description="Build sales and revenue charts in plain English — no coding required."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Configuration Panel */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Report Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {saveError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {saveError}
              </div>
            )}

            <Select
              id="builder-dashboard"
              label="Save to Dashboard"
              placeholder="Select a dashboard..."
              options={dashboards.map((d) => ({
                value: d._id,
                label: d.name,
              }))}
              value={targetDashboardId}
              disabled={isEditing || dashboards.length === 0}
              onChange={(e) => setTargetDashboardId(e.target.value)}
            />

            {!dashboardsQ.isLoading && dashboards.length === 0 && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                No dashboards found.{' '}
                <Link to="/dashboards" className="font-semibold underline">
                  Create a dashboard
                </Link>{' '}
                first to save charts.
              </p>
            )}

            <Input
              id="builder-title"
              label="Report Name"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                id="builder-source"
                label="Report About"
                placeholder={null}
                options={DATA_SOURCE_OPTIONS}
                value={dataSource}
                onChange={(e) => handleDataSourceChange(e.target.value)}
              />
              <Select
                id="builder-chart-type"
                label="Chart Style"
                placeholder={null}
                options={CHART_TYPE_OPTIONS}
                value={chartType}
                onChange={(e) => handleChartTypeChange(e.target.value)}
              />
            </div>

            <Select
              id="builder-metric"
              label="What to Measure"
              placeholder={null}
              options={metricOptions}
              value={metric}
              onChange={(e) => handleMetricChange(e.target.value)}
            />

            <Select
              id="builder-dimension"
              label="Break Down By"
              placeholder={null}
              options={DIMENSION_OPTIONS}
              value={dimension}
              onChange={(e) => setDimension(e.target.value)}
            />

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Filter Results (Optional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  id="builder-start"
                  label="From Date"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) =>
                    setFilters({ ...filters, startDate: e.target.value })
                  }
                />
                <Input
                  id="builder-end"
                  label="To Date"
                  type="date"
                  value={filters.endDate}
                  onChange={(e) =>
                    setFilters({ ...filters, endDate: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  id="builder-status"
                  label="Stage / Status"
                  placeholder="Any stage"
                  options={statusOptions}
                  value={filters.status}
                  onChange={(e) =>
                    setFilters({ ...filters, status: e.target.value })
                  }
                />
                <Select
                  id="builder-program"
                  label="Course / Program"
                  placeholder="All courses / programs"
                  options={programOptions}
                  value={filters.program}
                  onChange={(e) =>
                    setFilters({ ...filters, program: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={drillEnabled}
                  onChange={(e) => setDrillEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                Let team click bars or slices to view student/invoice details
              </label>

              {drillEnabled && (
                <Select
                  id="builder-drill-dim"
                  label="When clicked, first break down by (Optional)"
                  placeholder="Show matching records directly"
                  options={DIMENSION_OPTIONS.filter((d) => d.value !== '')}
                  value={secondaryDimension}
                  onChange={(e) => setSecondaryDimension(e.target.value)}
                />
              )}
            </div>

            <Button
              type="button"
              className="w-full"
              disabled={saveMutation.isPending || !targetDashboardId}
              onClick={() => {
                setSaveError('');
                saveMutation.mutate();
              }}
            >
              <Save className="w-4 h-4" />
              {saveMutation.isPending
                ? 'Saving...'
                : isEditing
                  ? 'Update Chart'
                  : 'Save Chart to Dashboard'}
            </Button>
          </CardContent>
        </Card>

        {/* Live Preview Panel */}
        <div className="lg:col-span-7 lg:sticky lg:top-6">
          <ChartCard
            title={title || 'Chart Preview'}
            subtitle={`Live preview · ${dataSource} · ${metric.replaceAll('_', ' ')}`}
            isLoading={previewQ.isLoading}
            isError={previewQ.isError}
            errorMessage={previewQ.error?.message}
            isEmpty={
              !previewQ.isLoading &&
              !previewQ.isError &&
              chartType !== 'kpi' &&
              previewSeries.length === 0
            }
            onRetry={() => previewQ.refetch()}
          >
            <ChartRenderer
              chartType={chartType}
              series={previewSeries}
              total={previewTotal}
              valueType={valueType}
            />
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
