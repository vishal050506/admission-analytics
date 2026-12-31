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
    return (
      <div className="h-full flex items-center justify-center">
        <span className="text-4xl font-semibold text-slate-900">
          {formatted}
        </span>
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
