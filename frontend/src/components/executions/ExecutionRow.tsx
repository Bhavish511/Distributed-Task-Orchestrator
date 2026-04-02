import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { TaskExecution } from '../../types/task.types';
import Badge from '../common/Badge';

export interface ExecutionRowProps {
  execution: TaskExecution;
}

const ExecutionRow: React.FC<ExecutionRowProps> = ({ execution }) => {
  const getVariant = (status: string) => {
    switch (status) {
      case 'SUCCESS': return 'success';
      case 'FAILED': return 'danger';
      case 'RUNNING':
      case 'EXECUTING': return 'info';
      case 'PENDING': return 'warning';
      default: return 'neutral';
    }
  };

  return (
    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors border-b border-slate-100 dark:border-slate-800 last:border-0">
      <td className="px-6 py-3 text-xs font-mono text-slate-500 dark:text-slate-400">
        #{execution.executionId.substring(0, 8)}
      </td>
      <td className="px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
        {execution.taskName || 'Unknown Task'}
      </td>
      <td className="px-6 py-3">
        <Badge variant={getVariant(execution.status)}>
          {execution.status}
        </Badge>
      </td>
      <td className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400">
        {formatDistanceToNow(new Date(execution.startTime), { addSuffix: true })}
      </td>
      <td className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400">
        {execution.duration != null ? `${execution.duration}ms` : '—'}
      </td>
      <td className="px-6 py-3">
        {execution.nodeId ? (
          <span className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-mono text-slate-500 dark:text-slate-400">
            {execution.nodeId}
          </span>
        ) : (
          <span className="text-[10px] text-slate-400">—</span>
        )}
      </td>
    </tr>
  );
};

export default ExecutionRow;
