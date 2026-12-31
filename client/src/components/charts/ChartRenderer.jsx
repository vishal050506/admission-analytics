import { IndianRupee, TrendingUp } from 'lucide-react';
import BarChartWidget from './BarChartWidget';
import LineChartWidget from './LineChartWidget';
import PieChartWidget from './PieChartWidget';
import { formatCurrency, formatNumber } from '../../utils/formatters';

export default function ChartRenderer({
  chartType,
  series = [],
  total = 0,
  valueType = 'number',
  onItemClick,
}) {
  if (chartType === 'kpi') {
    const formatted =
      valueType === 'currency' ? formatCurrency(total) : formatNumber(total);
    const Icon = valueType === 'currency' ? IndianRupee : TrendingUp;
    const topItems = (series || []).slice(0, 3);

    return (
      <div className="h-full w-full flex items-center justify-center overflow-hidden">
        <div className="w-full max-w-md rounded-xl border border-slate-200/80 bg-gradient-to-br from-sky-50/60 via-white to-slate-50/80 px-4 py-3 text-center shadow-2xs">
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-sky-100/80 text-sky-700 border border-sky-200/70 flex items-center justify-center shrink-0">
              <Icon className="w-3.5 h-3.5" />
            </div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              {valueType === 'currency' ? 'Collected Value' : 'Total Count'}
            </p>
          </div>
          <p className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatted}
          </p>

          {topItems.length > 0 ? (
            <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-center gap-1.5">
              {topItems.map((item) => (
                <span
                  key={item.key || item.label}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-slate-600"
                >
                  <span className="font-medium text-slate-800">{item.label}:</span>
                  <span className="tabular-nums">
                    {valueType === 'currency'
                      ? formatCurrency(item.value)
                      : formatNumber(item.value)}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 mt-2">
              Aggregated across your active filters &amp; role scope
            </p>
          )}
        </div>
      </div>
    );
  }

  if (chartType === 'line') {
    return <LineChartWidget data={series} valueType={valueType} />;
  }

  if (chartType === 'pie') {
    return (
      <PieChartWidget
        data={series}
        valueType={valueType}
        onSliceClick={onItemClick}
      />
    );
  }

  return (
    <BarChartWidget
      data={series}
      valueType={valueType}
      onBarClick={onItemClick}
    />
  );
}
