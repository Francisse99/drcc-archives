import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { formatPlural } from '../../utils/formatPlural';

export const ChartEvolution = ({
  parAnneeProduction = [],
  parAnneeEnregistrement = [],
}) => {
  const [mode, setMode] = useState('production'); // 'production' | 'enregistrement'
  const { isDark } = useTheme();

  const activeDataRaw =
    mode === 'production' ? parAnneeProduction : parAnneeEnregistrement;

  const chartData = (activeDataRaw || []).map((item) => ({
    annee: item.annee,
    total: Number(item.total) || 0,
  }));

  const axisColor = isDark ? '#64748b' : '#94a3b8';
  const gridColor = isDark ? '#1e293b' : '#f1f5f9';

  return (
    <div className="space-y-4">
      {/* Sélecteur de mode */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Évolution chronologique
        </span>
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 border border-transparent dark:border-slate-700/60 rounded-xl text-xs">
          <button
            onClick={() => setMode('production')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
              mode === 'production'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Année de production
          </button>
          <button
            onClick={() => setMode('enregistrement')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
              mode === 'enregistrement'
                ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Année d'enregistrement
          </button>
        </div>
      </div>

      {!chartData.length ? (
        <div className="h-64 flex items-center justify-center text-sm text-slate-400 dark:text-slate-500">
          Aucune donnée chronologique disponible
        </div>
      ) : (
        <div className="w-full h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 20, left: -10, bottom: 5 }}
            >
              <defs>
                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="#3b82f6"
                    stopOpacity={isDark ? 0.45 : 0.3}
                  />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                vertical={false}
              />
              <XAxis
                dataKey="annee"
                stroke={axisColor}
                fontSize={12}
                tickLine={false}
              />
              <YAxis
                stroke={axisColor}
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-slate-900 dark:bg-slate-800 border border-slate-700/80 text-white text-xs rounded-xl px-3 py-2 shadow-xl">
                        <p className="font-semibold">
                          Année {payload[0].payload.annee}
                        </p>
                        <p className="text-blue-400 mt-0.5">
                          {formatPlural(payload[0].value, 'archive')}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#colorTotal)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default ChartEvolution;
