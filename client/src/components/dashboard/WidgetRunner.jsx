import { useQuery } from '@tanstack/react-query';
import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import { analyticsService } from '../../services/analytics.service';
import { getMetricValueType } from '../../features/analytics/chartOptions';
import ChartCard from '../charts/ChartCard';
import ChartRenderer from '../charts/ChartRenderer';

export default function WidgetRunner({
  widget,
  globalFilters = {},
  canEdit = false,
  onEdit,
  onDelete,
  onItemClick,
}) {
  const mergedFilters = {
    ...(widget.filters || {}),
    ...(globalFilters.startDate ? { startDate: globalFilters.startDate } : {}),
    ...(globalFilters.endDate ? { endDate: globalFilters.endDate } : {}),
    ...(globalFilters.ownerId ? { ownerId: globalFilters.ownerId } : {}),
  };

  const payload = {
    dataSource: widget.dataSource,
    chartType: widget.chartType,
    metric: widget.metric,
    dimension: widget.dimension || null,
    filters: mergedFilters,
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['analytics', 'widget', widget.widgetId, payload],
    queryFn: () => analyticsService.query(payload),
    staleTime: 60 * 1000,
  });

  const series = data?.data?.series || [];
  const total = data?.data?.total ?? 0;
  const valueType = getMetricValueType(widget.dataSource, widget.metric);

  const isEmpty =
    !isLoading &&
    !isError &&
    widget.chartType !== 'kpi' &&
    series.length === 0;

  return (
    <ChartCard
      title={widget.title}
      subtitle={`${widget.dataSource} · ${widget.metric.replaceAll('_', ' ')}`}
      isLoading={isLoading}
      isError={isError}
      errorMessage={error?.message}
      isEmpty={isEmpty}
      onRetry={refetch}
      className="h-full"
      headerAction={
        canEdit ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="widget-drag-handle p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-grab active:cursor-grabbing"
              title="Drag to rearrange"
            >
              <GripVertical className="w-4 h-4" />
            </button>
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(widget)}
                className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                title="Edit chart"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(widget.widgetId)}
                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                title="Delete chart"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : null
      }
    >
      <ChartRenderer
        chartType={widget.chartType}
        series={series}
        total={total}
        valueType={valueType}
        onItemClick={
          onItemClick
            ? (item) => onItemClick(widget, item, mergedFilters)
            : undefined
        }
      />
    </ChartCard>
  );
}
