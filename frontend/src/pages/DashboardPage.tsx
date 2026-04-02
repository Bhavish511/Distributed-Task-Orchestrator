import React from 'react';
import { useStats } from '../hooks/useTasks';
import StatsGrid from '../components/dashboard/StatsGrid';
import ActivityChart from '../components/dashboard/ActivityChart';
import LiveFeed from '../components/dashboard/LiveFeed';
import { StatsSkeleton } from '../components/common/Skeleton';
import ErrorState from '../components/common/ErrorState';
import useTaskStore from '../store/taskStore';
import { useWebSocket } from '../hooks/useWebSocket';

const DashboardPage: React.FC = () => {
  const { data: stats, isLoading: statsLoading, isError, error, refetch } = useStats();
  const liveUpdates = useTaskStore((state) => state.liveUpdates);
  useWebSocket();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Page header */}
      <div>
        <h1 className="text-3xl font-bold dark:text-white mb-1">System Overview</h1>
        <p className="text-sm text-slate-500">Monitor your distributed task orchestrator in real-time.</p>
      </div>

      {/* KPI Cards */}
      {statsLoading ? (
        <StatsSkeleton />
      ) : isError ? (
        <ErrorState 
          message={error instanceof Error ? error.message : 'Failed to load dashboard statistics'} 
          onRetry={refetch} 
        />
      ) : (
        <StatsGrid stats={stats} />
      )}

      {/* Chart + Live Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          {/* Activity Chart directly takes data from stats if available, else empty array. 
              The backend returns `executionsByDay`. */}
          <ActivityChart data={stats?.executionsByDay || []} />
        </div>
        <div>
          <LiveFeed updates={liveUpdates} />
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
