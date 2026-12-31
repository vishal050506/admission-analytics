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
  color,
  onBarClick,
}) {
  const formatVal = valueType === 'currency' ? formatCurrency : formatNumber;
  const barColor = color || (valueType === 'currency' ? '#0d9488' : '#0284c7');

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
            backgroundColor: '#0f172a',
            border: 'none',
            borderRadius: '8px',
            color: '#f8fafc',
            fontSize: '12px',
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.15)',
          }}
          itemStyle={{ color: '#e2e8f0' }}
          labelStyle={{ color: '#ffffff', fontWeight: 600, marginBottom: '2px' }}
          formatter={(val) => [formatVal(val), valueType === 'currency' ? 'Revenue' : 'Count']}
        />
        <Bar
          dataKey="value"
          fill={barColor}
          radius={[4, 4, 0, 0]}
          maxBarSize={44}
          className={onBarClick ? 'cursor-pointer' : ''}
          onClick={(entry) => onBarClick && onBarClick(entry)}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
