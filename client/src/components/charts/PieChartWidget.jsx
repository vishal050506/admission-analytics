import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const PALETTE = [
  '#0284c7',
  '#0d9488',
  '#6366f1',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#64748b',
];

export default function PieChartWidget({
  data = [],
  valueType = 'number',
  onSliceClick,
}) {
  const formatVal = valueType === 'currency' ? formatCurrency : formatNumber;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="label"
          cx="50%"
          cy="48%"
          innerRadius={52}
          outerRadius={84}
          paddingAngle={2}
          className={onSliceClick ? 'cursor-pointer' : ''}
          onClick={(entry) => onSliceClick && onSliceClick(entry)}
        >
          {data.map((entry, idx) => (
            <Cell
              key={entry.key || entry.label || idx}
              fill={PALETTE[idx % PALETTE.length]}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: '#0f172a',
            border: 'none',
            borderRadius: '8px',
            color: '#f8fafc',
            fontSize: '12px',
            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.15)',
          }}
          itemStyle={{ color: '#e2e8f0' }}
          formatter={(val) => [formatVal(val), valueType === 'currency' ? 'Revenue' : 'Count']}
        />
        <Legend
          wrapperStyle={{ fontSize: '11px' }}
          iconType="circle"
          iconSize={8}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
