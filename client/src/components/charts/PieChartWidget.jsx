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
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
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
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            fontSize: '12px',
          }}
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
