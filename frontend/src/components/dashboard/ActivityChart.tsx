import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { ExecutionsByDay } from '../../types/task.types';

const RANGE_OPTIONS = ['7 days', '30 days'];

const CustomTooltip: React.FC<any> = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 p-3 text-xs">
      <p className="font-bold text-slate-600 dark:text-slate-300 mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1 last:mb-0">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-500 dark:text-slate-400 capitalize">{p.name}:</span>
          <span className="font-bold text-slate-700 dark:text-slate-200">{p.value}</span>
        </div>
      ))}
    </div>
  );
};

export interface ActivityChartProps {
  data: ExecutionsByDay[];
}

const ActivityChart: React.FC<ActivityChartProps> = ({ data }) => {
  const [chartType, setChartType] = useState<'Area' | 'Bar'>('Area');
  const [range, setRange] = useState<string>('7 days');
  const [isFading, setIsFading] = useState(false);

  // Apply fade transition
  const handleTypeChange = (newType: 'Area' | 'Bar') => {
    if (newType === chartType) return;
    setIsFading(true);
    setTimeout(() => {
      setChartType(newType);
      setIsFading(false);
    }, 150);
  };

  const sliceCount = range === '7 days' ? 7 : 30;
  const chartData = data ? data.slice(-sliceCount) : [];

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 flex-shrink-0">
        <div>
          <h3 className="font-bold text-base dark:text-white">Task Execution Activity</h3>
          <p className="text-xs text-slate-500 mt-0.5">Executions over time (Success vs. Failed)</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Chart-type toggle */}
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {(['Area', 'Bar'] as const).map((t) => (
              <button
                key={t}
                onClick={() => handleTypeChange(t)}
                aria-label={`Show ${t} Chart`}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  chartType === t
                    ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Select data range"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold px-3 py-1.5 focus:ring-2 focus:ring-primary-500/20 outline-none dark:text-slate-300 transition-colors"
          >
            {RANGE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* Chart */}
      <div 
        className="flex-1 w-full min-h-[300px]"
        style={{
          opacity: isFading ? 0 : 1,
          transition: 'opacity 150ms ease-in-out',
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'Area' ? (
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gradSuccess" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradFailed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f020" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dx={-4} />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
              <Area type="monotone" dataKey="success" name="Successful" stroke="#22c55e" strokeWidth={2.5} fillOpacity={1} fill="url(#gradSuccess)" />
              <Area type="monotone" dataKey="failed" name="Failed" stroke="#ef4444" strokeWidth={2.5} fillOpacity={1} fill="url(#gradFailed)" />
            </AreaChart>
          ) : (
            <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f020" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dx={-4} />
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
              <Bar dataKey="success" name="Successful" fill="#22c55e" radius={[2, 2, 0, 0]} maxBarSize={40} />
              <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[2, 2, 0, 0]} maxBarSize={40} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ActivityChart;
