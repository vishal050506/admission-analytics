import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompact, formatCurrency, formatNumber } from '../../utils/formatters';

export default function BarChartWidget({
  data = [],
  valueType = 'number',
  color = '#4f46e5',
  onBarClick,
}) {
  const formatVal = valueType === 'currency' ? formatCurrency : formatNumber;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={{ stroke: '#e2e8f0' }}
          tickLine={false}
          interval={0}
          angle={data.length > 5 ? -20 : 0}
          textAnchor={data.length > 5 ? 'end' : 'middle'}
          height={data.length > 5 ? 52 : 30}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#64748b' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={formatCompact}
          width={48}
        />
        <Tooltip
          cursor={{ fill: '#f1f5f9' }}
          contentStyle={{
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            fontSize: '12px',
          }}
          formatter={(val) => [formatVal(val), valueType === 'currency' ? 'Revenue' : 'Count']}
        />
        <Bar
          dataKey="value"
          fill={color}
          radius={[6, 6, 0, 0]}
          maxBarSize={44}
          className={onBarClick ? 'cursor-pointer' : ''}
          onClick={(entry) => onBarClick && onBarClick(entry)}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
