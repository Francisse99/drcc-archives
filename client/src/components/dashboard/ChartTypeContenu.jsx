import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { formatPlural } from '../../utils/formatPlural';

const TYPE_COLORS = {
  photo: '#3b82f6',
  vidéo: '#a855f7',
  audio: '#f97316',
  document: '#10b981',
  autre: '#64748b',
};

const TYPE_LABELS = {
  photo: 'Photo',
  vidéo: 'Vidéo',
  audio: 'Audio',
  document: 'Document',
  autre: 'Autre',
};

export const ChartTypeContenu = ({ data = [] }) => {
  const { isDark } = useTheme();

  const chartData = (data || []).map((item) => ({
    name: TYPE_LABELS[item.type_contenu] || item.type_contenu,
    type: item.type_contenu,
    value: Number(item.total) || 0,
    color: TYPE_COLORS[item.type_contenu] || '#94a3b8',
  }));

  if (!chartData.length || chartData.every((d) => d.value === 0)) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
        Aucune donnée de type de contenu enregistrée
      </div>
    );
  }

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="46%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
            stroke={isDark ? '#0f172a' : '#ffffff'}
            strokeWidth={2}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0];
                return (
                  <div className="bg-slate-900 dark:bg-slate-800 border border-slate-700/80 text-white text-xs rounded-xl px-3 py-2 shadow-xl">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-slate-300 mt-0.5">
                      {formatPlural(item.value, 'document')}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{
              fontSize: '12px',
              paddingTop: '10px',
              color: isDark ? '#94a3b8' : '#475569',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ChartTypeContenu;
