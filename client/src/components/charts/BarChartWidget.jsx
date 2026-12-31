import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatCompact,
  formatCurrency,
  formatNumber,
} from '../../utils/formatters';

export default function BarChartWidget({
  data = [],
  valueType = 'number',
  color,
  onBarClick,
}) {
  const formatVal = valueType === 'currency' ? formatCurrency : formatNumber;
  const barColor = color || (valueType === 'currency' ? '#0d9488' : '#0284c7');
  const isDense = data.length > 8;

  if (isDense) {
    const chartHeight = Math.max(260, data.length * 28);
    return (
      <div className="w-full h-full overflow-y-auto pr-1">
        <div style={{ height: `${chartHeight}px`, width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
                tickFormatter={formatCompact}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={115}
                tick={{ fontSize: 11, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
                formatter={(val) => [
                  formatVal(val),
                  valueType === 'currency' ? 'Revenue' : 'Count',
                ]}
              />
              <Bar
                dataKey="value"
                fill={barColor}
                radius={[0, 6, 6, 0]}
                barSize={16}
                className={onBarClick ? 'cursor-pointer' : ''}
                onClick={(entry) => onBarClick && onBarClick(entry)}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="#e2e8f0"
          vertical={false}
        />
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
          formatter={(val) => [
            formatVal(val),
            valueType === 'currency' ? 'Revenue' : 'Count',
          ]}
        />
        <Bar
          dataKey="value"
          fill={barColor}
          radius={[6, 6, 0, 0]}
          maxBarSize={44}
          className={onBarClick ? 'cursor-pointer' : ''}
          onClick={(entry) => onBarClick && onBarClick(entry)}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
