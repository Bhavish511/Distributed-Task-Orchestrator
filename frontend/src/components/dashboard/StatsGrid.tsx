import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  PlayCircle,
  TrendingUp,
  TrendingDown,
  BarChart2,
  Server,
  Activity,
  LucideIcon
} from 'lucide-react';
import { DashboardStats } from '../../types/task.types';

interface StatCardProps {
  title: string;
  value: string | number | null;
  subValue?: string;
  icon: LucideIcon;
  trend?: number;
  color: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}

const StatCard: React.FC<StatCardProps> = ({ title, value, subValue, icon: Icon, trend, color }) => {
  const colorMap: Record<string, string> = {
    primary: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    danger:  'bg-rose-500/10 text-rose-400 border-rose-500/20',
    info:    'bg-sky-500/10 text-sky-400 border-sky-500/20',
  };

  return (
    <div className="glass-card interactive-card p-6 rounded-3xl border-white/10 flex flex-col relative overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 blur-3xl -mr-8 -mt-8 pointer-events-none" />
      <div className="flex justify-between items-start mb-6">
        <div className={`p-4 rounded-2xl border ${colorMap[color]}`}>
          <Icon size={24} aria-hidden="true" />
        </div>
        {trend !== undefined && (
          <div
            className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-lg ${
              trend >= 0 ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 dark:text-emerald-400' : 'text-rose-600 bg-rose-50 dark:bg-rose-900/20 dark:text-rose-400'
            }`}
          >
            {trend >= 0 ? <TrendingUp size={11} aria-hidden="true" /> : <TrendingDown size={11} aria-hidden="true" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-0.5">{title}</p>
      <p className="text-2xl font-black text-slate-900 dark:text-white">{value ?? '—'}</p>
      {subValue && <p className="text-[11px] text-slate-400 mt-1">{subValue}</p>}
    </div>
  );
};

export interface StatsGridProps {
  stats: DashboardStats | undefined;
}

const StatsGrid: React.FC<StatsGridProps> = ({ stats }) => {
  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-5">
      <StatCard
        title="Total Tasks"
        value={stats.totalTasks}
        icon={Clock}
        color="primary"
        subValue="Registered config"
      />
      <StatCard
        title="Successful"
        value={stats.successful}
        icon={CheckCircle2}
        color="success"
        subValue="Last 24h"
      />
      <StatCard
        title="Failed"
        value={stats.failed}
        icon={AlertCircle}
        color="danger"
        subValue="Last 24h"
      />
      <StatCard
        title="Running Now"
        value={stats.runningNow ?? 0}
        icon={PlayCircle}
        color="info"
        subValue="Live tasks"
      />
      <StatCard
        title="Success Rate"
        value={stats.successRate !== null && stats.successRate !== undefined ? `${stats.successRate.toFixed(1)}%` : 'N/A'}
        icon={BarChart2}
        color="primary"
        subValue="All time"
      />
      <StatCard
        title="Active Nodes"
        value={stats.activeNodes ?? 0}
        icon={Server}
        color="warning"
        subValue="Cluster size"
      />
      <StatCard
        title="System Uptime"
        value={`${stats.uptimeHours}h`}
        icon={Activity}
        color="info"
        subValue="Instance age"
      />
    </div>
  );
};

export default StatsGrid;
