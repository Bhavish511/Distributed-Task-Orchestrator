import React, { useState, useMemo } from 'react';
import { Search, Download } from 'lucide-react';
import { useAllExecutions } from '../hooks/useTasks';
import Button from '../components/common/Button';
import { TableSkeleton } from '../components/common/Skeleton';
import ErrorState from '../components/common/ErrorState';
import ExecutionRow from '../components/executions/ExecutionRow';
import { TaskExecution } from '../types/task.types';

const STATUS_FILTERS = ['ALL', 'SUCCESS', 'FAILED', 'RUNNING'];

const HistoryPage: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  const { data: executionsData, isLoading, isError, error, refetch } = useAllExecutions(currentPage);

  const filtered = useMemo(() => {
    const items = executionsData?.content || [];
    return items.filter((item: TaskExecution) => {
      const matchSearch =
        !search ||
        item.taskName?.toLowerCase().includes(search.toLowerCase()) ||
        item.nodeId?.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [executionsData, search, statusFilter]);

  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const headers = ['Execution ID', 'Task Name', 'Status', 'Start Time', 'Duration (ms)', 'Worker Node'];
    const rows = filtered.map(exec => [
      exec.executionId,
      exec.taskName || 'N/A',
      exec.status,
      exec.startTime,
      exec.duration ?? '',
      exec.nodeId || 'N/A'
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `executions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold dark:text-white mb-1">Execution History</h1>
          <p className="text-slate-500 text-sm">Review past task performance and failures across the system.</p>
        </div>
        <Button variant="secondary" icon={Download} aria-label="Export CSV" onClick={handleExportCSV}>Export CSV</Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by task name or node..."
            aria-label="Search execution history"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none transition-all dark:text-slate-200"
          />
        </div>
        <div className="flex gap-2">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              aria-label={`Filter by status ${s}`}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                statusFilter === s
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-500/20'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table Area */}
      {isLoading ? (
        <TableSkeleton rows={10} /> /* Section 8: TableSkeleton with 10 rows for history */
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : 'Error loading history'} onRetry={refetch} />
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50/50 dark:bg-slate-800/30">
                  <th className="px-6 py-4">Execution ID</th>
                  <th className="px-6 py-4">Task Name</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Start Time</th>
                  <th className="px-6 py-4">Duration</th>
                  <th className="px-6 py-4">Worker Node</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-400 text-sm">
                      No executions match your filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => (
                    <ExecutionRow key={item.executionId} execution={item} />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {!isLoading && !isError && (
        <div className="flex justify-between items-center px-1">
          <p className="text-sm text-slate-500">
            Showing <span className="font-bold text-slate-900 dark:text-white">{filtered.length}</span> of{' '}
            <span className="font-bold text-slate-900 dark:text-white">{executionsData?.totalElements ?? 0}</span> executions
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={currentPage === 0} onClick={() => setCurrentPage((p) => Math.max(0, p - 1))} aria-label="Previous page">
              ← Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={(executionsData?.totalPages ?? 0) <= currentPage + 1}
              onClick={() => setCurrentPage((p) => p + 1)}
              aria-label="Next page"
            >
              Next →
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryPage;
