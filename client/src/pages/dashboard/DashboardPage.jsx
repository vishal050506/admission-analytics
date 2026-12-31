import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  IndianRupee,
  Percent,
  RefreshCw,
  Users as UsersIcon,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/ui/Button';
import DashboardFilters from '../../components/filters/DashboardFilters';
import KpiCard from '../../components/charts/KpiCard';
import ChartCard from '../../components/charts/ChartCard';
import ChartRenderer from '../../components/charts/ChartRenderer';
import DrillDownModal from '../../components/charts/DrillDownModal';
import { analyticsService } from '../../services/analytics.service';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent,
} from '../../utils/formatters';

const INITIAL_FILTERS = {
  startDate: '',
  endDate: '',
  ownerId: '',
};

const cleanFilters = (filters) => {
  const cleaned = {};
  if (filters.startDate) cleaned.startDate = filters.startDate;
  if (filters.endDate) cleaned.endDate = filters.endDate;
  if (filters.ownerId) cleaned.ownerId = filters.ownerId;
  return cleaned;
};

const useAnalyticsWidget = (key, payload) => {
  return useQuery({
    queryKey: ['analytics', key, payload],
    queryFn: () => analyticsService.query(payload),
    staleTime: 60 * 1000,
  });
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [drillConfig, setDrillConfig] = useState(null);
  const [liveRefresh, setLiveRefresh] = useState(false);

  const filters = useMemo(
    () => ({
      startDate: searchParams.get('startDate') || '',
      endDate: searchParams.get('endDate') || '',
      ownerId: searchParams.get('ownerId') || '',
    }),
    [searchParams]
  );

  const setFilters = (nextFilters) => {
    const next = new URLSearchParams();
    if (nextFilters.startDate) next.set('startDate', nextFilters.startDate);
    if (nextFilters.endDate) next.set('endDate', nextFilters.endDate);
    if (nextFilters.ownerId) next.set('ownerId', nextFilters.ownerId);
    setSearchParams(next, { replace: true });
  };

  const apiFilters = useMemo(() => cleanFilters(filters), [filters]);

  useEffect(() => {
    if (!liveRefresh) return undefined;
    const id = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    }, 30000);
    return () => clearInterval(id);
  }, [liveRefresh, queryClient]);

  // KPIs
  const totalLeadsQ = useAnalyticsWidget('kpi-total-leads', {
    dataSource: 'leads',
    chartType: 'kpi',
    metric: 'total_leads',
    filters: apiFilters,
  });

  const totalRevenueQ = useAnalyticsWidget('kpi-total-revenue', {
    dataSource: 'invoices',
    chartType: 'kpi',
    metric: 'total_revenue',
    filters: apiFilters,
  });

  const admittedLeadsQ = useAnalyticsWidget('kpi-admitted-leads', {
    dataSource: 'leads',
    chartType: 'kpi',
    metric: 'total_leads',
    filters: { ...apiFilters, status: 'admitted' },
  });

  const totalLeads = totalLeadsQ.data?.data?.total ?? 0;
  const totalRevenue = totalRevenueQ.data?.data?.total ?? 0;
  const admittedLeads = admittedLeadsQ.data?.data?.total ?? 0;
  const conversionRate =
    totalLeads > 0 ? (admittedLeads / totalLeads) * 100 : 0;

  // Charts
  const byCounsellorQ = useAnalyticsWidget('by-counsellor', {
    dataSource: 'leads',
    chartType: 'bar',
    metric: 'leads_by_counsellor',
    filters: apiFilters,
  });

  const bySourceQ = useAnalyticsWidget('by-source', {
    dataSource: 'leads',
    chartType: 'pie',
    metric: 'leads_by_source',
    filters: apiFilters,
  });

  const byProgramQ = useAnalyticsWidget('by-program', {
    dataSource: 'leads',
    chartType: 'bar',
    metric: 'leads_by_program',
    filters: apiFilters,
  });

  const monthlyTrendQ = useAnalyticsWidget('monthly-trend', {
    dataSource: 'leads',
    chartType: 'line',
    metric: 'leads_over_time',
    filters: apiFilters,
  });

  const revenueByProgramQ = useAnalyticsWidget('revenue-by-program', {
    dataSource: 'invoices',
    chartType: 'bar',
    metric: 'revenue_by_program',
    filters: apiFilters,
  });

  const chartConfigs = [
    {
      id: 'source',
      title: 'Enquiries by Source',
      subtitle: 'Click a slice to drill down by program & records',
      dataSource: 'leads',
      metric: 'leads_by_source',
      dimension: 'source',
      secondaryDimension: 'program',
      chartType: 'pie',
      valueType: 'number',
      query: bySourceQ,
    },
    {
      id: 'program',
      title: 'Enquiries by Program',
      subtitle: 'Click a bar to drill down by status & records',
      dataSource: 'leads',
      metric: 'leads_by_program',
      dimension: 'program',
      secondaryDimension: 'status',
      chartType: 'bar',
      valueType: 'number',
      query: byProgramQ,
    },
    {
      id: 'counsellor',
      title: 'Enquiries by Counsellor',
      subtitle: 'Click a bar to drill down by source & records',
      dataSource: 'leads',
      metric: 'leads_by_counsellor',
      dimension: 'counsellor',
      secondaryDimension: 'source',
      chartType: 'bar',
      valueType: 'number',
      query: byCounsellorQ,
      spanFull: true,
    },
    {
      id: 'trend',
      title: 'Monthly Enquiry Trends',
      subtitle: 'Business months (26th–25th, Asia/Kolkata 7 PM cutoff)',
      dataSource: 'leads',
      metric: 'leads_over_time',
      dimension: 'businessMonth',
      secondaryDimension: 'source',
      chartType: 'line',
      valueType: 'number',
      query: monthlyTrendQ,
    },
    {
      id: 'revenue-program',
      title: 'Revenue by Program',
      subtitle: 'Click a bar to drill down by counsellor & invoices',
      dataSource: 'invoices',
      metric: 'revenue_by_program',
      dimension: 'program',
      secondaryDimension: 'counsellor',
      chartType: 'bar',
      valueType: 'currency',
      query: revenueByProgramQ,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Admissions Analytics Dashboard"
        description="Real-time lead conversion and net revenue performance across business months."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={liveRefresh ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setLiveRefresh((v) => !v)}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${liveRefresh ? 'animate-spin' : ''}`}
              />
              {liveRefresh ? 'Live (30s)' : 'Auto-Refresh: Off'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                queryClient.invalidateQueries({ queryKey: ['analytics'] })
              }
            >
              Refresh Now
            </Button>
          </div>
        }
      />

      <DashboardFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title="Total Leads"
          value={formatNumber(totalLeads)}
          subtitle="Unique canonical leads"
          icon={UsersIcon}
          accent="sky"
          isLoading={totalLeadsQ.isLoading}
          isError={totalLeadsQ.isError}
          onClick={() => navigate('/leads')}
        />
        <KpiCard
          title="Total Revenue"
          value={formatCompactCurrency(totalRevenue)}
          subtitle={`Exact: ${formatCurrency(totalRevenue)}`}
          icon={IndianRupee}
          accent="teal"
          isLoading={totalRevenueQ.isLoading}
          isError={totalRevenueQ.isError}
          onClick={() => navigate('/invoices')}
        />
        <KpiCard
          title="Admitted Leads"
          value={formatNumber(admittedLeads)}
          subtitle="Confirmed admissions"
          icon={CheckCircle2}
          accent="emerald"
          isLoading={admittedLeadsQ.isLoading}
          isError={admittedLeadsQ.isError}
          onClick={() => navigate('/leads')}
        />
        <KpiCard
          title="Conversion Rate"
          value={formatPercent(conversionRate)}
          subtitle="Admitted / Total leads"
          icon={Percent}
          accent="amber"
          isLoading={totalLeadsQ.isLoading || admittedLeadsQ.isLoading}
          isError={totalLeadsQ.isError || admittedLeadsQ.isError}
        />
      </div>

      {/* Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {chartConfigs.map((cfg) => {
          const series = cfg.query.data?.data?.series || [];
          const total = cfg.query.data?.data?.total ?? 0;

          return (
            <ChartCard
              key={cfg.id}
              title={cfg.title}
              subtitle={cfg.subtitle}
              isLoading={cfg.query.isLoading}
              isError={cfg.query.isError}
              errorMessage={cfg.query.error?.message}
              isEmpty={!cfg.query.isLoading && !cfg.query.isError && series.length === 0}
              onRetry={() => cfg.query.refetch()}
              className={cfg.spanFull ? 'lg:col-span-2' : ''}
            >
              <ChartRenderer
                chartType={cfg.chartType}
                series={series}
                total={total}
                valueType={cfg.valueType}
                onItemClick={(item) =>
                  setDrillConfig({
                    title: cfg.title,
                    dataSource: cfg.dataSource,
                    metric: cfg.metric,
                    dimension: cfg.dimension,
                    secondaryDimension: cfg.secondaryDimension,
                    clickedKey: item.key ?? item.label,
                    clickedLabel: item.label,
                    filters: apiFilters,
                  })
                }
              />
            </ChartCard>
          );
        })}
      </div>

      <DrillDownModal
        isOpen={Boolean(drillConfig)}
        onClose={() => setDrillConfig(null)}
        config={drillConfig}
      />
    </div>
  );
}
