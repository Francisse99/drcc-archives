import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { formatPlural } from '../../utils/formatPlural';

const SUPPORT_COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

export const ChartSupports = ({ data = [] }) => {
  const { isDark } = useTheme();

  const chartData = (data || []).map((item) => ({
    name: item.type_support || 'Non spécifié',
    total: Number(item.total) || 0,
  }));

  if (!chartData.length || chartData.every((d) => d.total === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
        Aucun support physique répertorié
      </div>
    );
  }

  const axisColor = isDark ? '#64748b' : '#94a3b8';

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
        >
          <XAxis type="number" allowDecimals={false} stroke={axisColor} fontSize={12} />
          <YAxis
            type="category"
            dataKey="name"
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            width={100}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-slate-900 dark:bg-slate-800 border border-slate-700/80 text-white text-xs rounded-xl px-3 py-2 shadow-xl">
                    <p className="font-semibold">{payload[0].payload.name}</p>
                    <p className="text-indigo-400 mt-0.5">
                      {formatPlural(payload[0].value, 'support')}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar dataKey="total" radius={[0, 6, 6, 0]} maxBarSize={25}>
            {chartData.map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={SUPPORT_COLORS[index % SUPPORT_COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ChartSupports;
