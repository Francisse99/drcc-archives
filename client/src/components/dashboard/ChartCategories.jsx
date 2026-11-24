import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { formatPlural } from '../../utils/formatPlural';

export const ChartCategories = ({ data = [] }) => {
  const { isDark } = useTheme();

  const chartData = (data || []).map((item) => ({
    name: item.nom_categorie || `Catégorie #${item.id_categorie}`,
    total: Number(item.total) || 0,
  }));

  if (!chartData.length) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
        Aucune donnée de catégorie enregistrée
      </div>
    );
  }

  const axisColor = isDark ? '#64748b' : '#94a3b8';
  const gridColor = isDark ? '#1e293b' : '#f1f5f9';

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 20, left: -10, bottom: 25 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="name"
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            interval={0}
            angle={-15}
            textAnchor="end"
          />
          <YAxis
            stroke={axisColor}
            fontSize={12}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-slate-900 dark:bg-slate-800 border border-slate-700/80 text-white text-xs rounded-xl px-3 py-2 shadow-xl">
                    <p className="font-semibold">{payload[0].payload.name}</p>
                    <p className="text-blue-400 mt-0.5">
                      {formatPlural(payload[0].value, 'archive')}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar
            dataKey="total"
            fill="#3b82f6"
            radius={[6, 6, 0, 0]}
            maxBarSize={45}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ChartCategories;
