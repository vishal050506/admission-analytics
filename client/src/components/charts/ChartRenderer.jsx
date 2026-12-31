import { IndianRupee, TrendingUp } from 'lucide-react';
import BarChartWidget from './BarChartWidget';
import LineChartWidget from './LineChartWidget';
import PieChartWidget from './PieChartWidget';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from '../../utils/formatters';

export default function ChartRenderer({
  chartType,
  series = [],
  total = 0,
  valueType = 'number',
  onItemClick,
}) {
  if (chartType === 'kpi') {
    const formatted =
      valueType === 'currency'
        ? formatCompactCurrency(total)
        : formatNumber(total);
    const Icon = valueType === 'currency' ? IndianRupee : TrendingUp;
    const topItems = (series || []).slice(0, 3);

    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-center px-2 py-1">
        <div className="flex items-center justify-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {valueType === 'currency' ? 'Collected Value' : 'Total Count'}
          </p>
        </div>

        <p className="text-4xl font-bold tracking-tight text-slate-900 tabular-nums mt-1">
          {formatted}
        </p>

        {topItems.length > 0 ? (
          <div className="mt-3 pt-3 border-t border-slate-100 w-full flex flex-wrap items-center justify-center gap-1.5">
            {topItems.map((item) => (
              <span
                key={item.key || item.label}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/80 text-xs text-slate-600"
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
