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
      <div className="h-full flex items-center justify-center p-2">
        <div className="w-full max-w-md rounded-xl border border-slate-200/80 bg-gradient-to-br from-sky-50/60 via-white to-slate-50/80 p-6 text-center shadow-2xs">
          <div className="mx-auto w-11 h-11 rounded-xl bg-sky-100/80 text-sky-700 border border-sky-200/70 flex items-center justify-center mb-3">
            <Icon className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {valueType === 'currency' ? 'Collected Value' : 'Total Count'}
          </p>
          <p className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 tabular-nums mt-1.5">
            {formatted}
          </p>

          {topItems.length > 0 ? (
            <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-center gap-2">
              {topItems.map((item) => (
                <span
                  key={item.key || item.label}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs text-slate-600"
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
            <p className="text-xs text-slate-400 mt-3">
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
