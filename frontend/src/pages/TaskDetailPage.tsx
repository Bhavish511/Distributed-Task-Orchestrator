import React from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Settings,
  Terminal,
  Clock,
  Activity,
  Calendar,
  Code,
  Zap,
  RefreshCw,
  LucideIcon
} from 'lucide-react';
import { useTask, useTaskExecutions, useRunTask, useTaskChildren } from '../hooks/useTasks';
import Button from '../components/common/Button';
import { CardSkeleton } from '../components/common/Skeleton';
import ErrorState from '../components/common/ErrorState';
import TaskStatusBadge from '../components/tasks/TaskStatusBadge';
import ExecutionRow from '../components/executions/ExecutionRow';
import DependencyGraph from '../components/tasks/DependencyGraph';
import { format } from 'date-fns';

interface DetailCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

const DetailCard: React.FC<DetailCardProps> = ({ icon: Icon, label, value }) => (
  <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800">
    <div className="p-2.5 bg-white dark:bg-slate-800 rounded-xl text-primary-600 shadow-sm">
      <Icon size={18} aria-hidden="true" />
    </div>
    <div>
      <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">{label}</p>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  </div>
);

const TaskDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: task, isLoading: taskLoading, isError: isTaskError, error: taskError, refetch } = useTask(id);
  const { data: parentTask } = useTask(task?.parentTaskId || undefined);
  const { data: children } = useTaskChildren(id);
  const { data: executions, isLoading: execLoading, isError: isExecError, error: execError, refetch: refetchExec } = useTaskExecutions(id);
  const runTask = useRunTask();

  if (isTaskError) {
    return (
      <div className="h-96 flex items-center justify-center">
        <ErrorState message={taskError instanceof Error ? taskError.message : 'Failed to load task details'} onRetry={refetch} />
      </div>
    );
  }

  if (taskLoading) {
    return (
      <div className="space-y-8 animate-in fade-in py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-16">
          {[...Array(4)].map((_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-500 text-lg font-semibold">Task not found</p>
        <Link to="/tasks" aria-label="Back to Tasks">
          <Button variant="secondary" icon={ArrowLeft}>Back to Tasks</Button>
        </Link>
      </div>
    );
  }

  const handleRun = async () => {
    if (!id) return;
    try {
      await runTask.mutateAsync(id);
      refetch();
      refetchExec();
    } catch {
      // toast in hook
    }
  };

  const safeParse = (str?: string) => {
    try { return JSON.stringify(JSON.parse(str || '{}'), null, 2); }
    catch { return str || '{}'; }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Breadcrumb + Title */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <Link to="/tasks" aria-label="Back to Tasks List">
          <Button variant="ghost" size="sm" icon={ArrowLeft}>Back</Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold dark:text-white flex items-center gap-3 flex-wrap">
            {task.taskName}
            <TaskStatusBadge status={task.status} />
          </h1>
          <p className="text-slate-500 text-sm mt-1">{task.description || 'No description provided'}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={RefreshCw}
            size="sm"
            onClick={() => { refetch(); refetchExec(); }}
            aria-label="Refresh Task Details"
          >
            Refresh
          </Button>
          <Button
            icon={Zap}
            size="sm"
            isLoading={runTask.isPending}
            onClick={handleRun}
            aria-label="Run task now"
            className="bg-amber-500 hover:bg-amber-600 shadow-amber-500/20"
          >
            Run Now
          </Button>
        </div>
      </div>

      {/* Detail cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <DetailCard icon={Calendar} label="Cron Schedule" value={task.cronExpression} />
        <DetailCard
          icon={Clock}
          label="Next Run"
          value={task.nextRunAt ? format(new Date(task.nextRunAt), 'MMM d, HH:mm:ss') : 'Not scheduled'}
        />
        <DetailCard
          icon={Activity}
          label="Last Success"
          value={task.lastExecutionAt ? format(new Date(task.lastExecutionAt), 'MMM d, HH:mm') : 'Never'}
        />
        <DetailCard
          icon={Settings}
          label="Parent Task"
          value={parentTask ? parentTask.taskName : task.parentTaskId ? 'Loading parent...' : 'None (Root)'}
        />
        <DetailCard icon={Terminal} label="Task ID" value={`#${task.taskId.substring(0, 8)}`} />
      </div>
      
      {/* Visual DAG Graph */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h3 className="font-bold text-lg dark:text-white flex items-center gap-2">
            <Activity size={18} className="text-indigo-500" aria-hidden="true" />
            Task Dependency Graph
          </h3>
        </div>
        <div className="p-2">
          <DependencyGraph 
            currentTask={task} 
            parentTask={parentTask} 
            children={children || []} 
          />
        </div>
      </div>

      {/* Chart area + Payload */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Execution History */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden h-full">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
              <h3 className="font-bold text-lg dark:text-white flex items-center gap-2">
                <Terminal size={18} className="text-primary-500" aria-hidden="true" />
                Execution History
              </h3>
            </div>
            {execLoading ? (
              <div className="p-8">
                {/* Fallback to simple local pulsing if not using full TableSkeleton for small areas, or use TableSkeleton */}
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-12 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl" />
                  ))}
                </div>
              </div>
            ) : isExecError ? (
              <ErrorState message={execError instanceof Error ? execError.message : 'Error loading history'} onRetry={refetchExec} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50/30 dark:bg-slate-800/20">
                      <th className="px-6 py-3">ID</th>
                      <th className="px-6 py-3">Task Name</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Time</th>
                      <th className="px-6 py-3">Duration</th>
                      <th className="px-6 py-3">Node</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(executions?.content || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                          No executions yet for this task.
                        </td>
                      </tr>
                    ) : (
                      (executions?.content || []).map((exec) => (
                        <ExecutionRow key={exec.executionId} execution={exec} />
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Payload */}
        <div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 h-full">
            <h3 className="font-bold text-lg dark:text-white flex items-center gap-2 mb-4">
              <Code size={18} className="text-primary-500" aria-hidden="true" />
              Payload
            </h3>
            <div className="bg-slate-950 rounded-xl p-4 overflow-auto max-h-[400px]">
              <pre className="text-emerald-400 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                {safeParse(task.payload)}
              </pre>
            </div>
          </div>
        </div>
      </div>

      {/* Child Tasks Section removed in favor of Graph, but we can keep it as a simple list below the graph if desired. 
          For now, I will remove the duplicate child task section as the Graph already shows them. */}
    </div>
  );
};

export default TaskDetailPage;
