import React, { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useTasks, useCreateTask, useUpdateTask, useDeleteTask, useRunTask, useToggleTaskStatus } from '../hooks/useTasks';
import TaskTable from '../components/tasks/TaskTable';
import TaskForm from '../components/tasks/TaskForm';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import { TableSkeleton } from '../components/common/Skeleton';
import ErrorState from '../components/common/ErrorState';
import useTaskStore from '../store/taskStore';
import { ScheduledTask, CreateTaskRequest, TaskStatus } from '../types/task.types';

const STATUS_FILTERS: (TaskStatus | 'ALL')[] = ['ALL', 'ACTIVE', 'PAUSED', 'RUNNING'];

const TasksPage: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ScheduledTask | null>(null);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');

  const searchQuery = useTaskStore((s) => s.searchQuery);

  const { data: tasksData, isLoading, isError, error, refetch } = useTasks(currentPage);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const runTask   = useRunTask();
  const toggleTask = useToggleTaskStatus();

  const tasks = useMemo(() => {
    const all = tasksData?.content || [];
    return all.filter((t: ScheduledTask) => {
      const searchLower = searchQuery.toLowerCase();
      const matchSearch = !searchQuery || 
        t.taskName?.toLowerCase().includes(searchLower) ||
        t.tags?.toLowerCase().includes(searchLower);
      const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [tasksData, searchQuery, statusFilter]);

  const handleCreate = async (data: any) => {
    try {
      await createTask.mutateAsync(data as CreateTaskRequest);
      setIsModalOpen(false);
    } catch (err) {
      // toast handled in hook
    }
  };

  const handleUpdate = async (data: any) => {
    try {
      if (editingTask) {
        await updateTask.mutateAsync({ id: editingTask.taskId, ...data });
        setEditingTask(null);
        setIsModalOpen(false);
      }
    } catch (err) {
      // toast handled in hook
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this task? This cannot be undone.')) {
      await deleteTask.mutateAsync(id);
    }
  };

  const handleToggle = async (task: ScheduledTask) => {
    await toggleTask.mutateAsync(task.taskId);
  };

  const handleRun = async (id: string) => {
    await runTask.mutateAsync(id);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold dark:text-white mb-1">Scheduled Tasks</h1>
          <p className="text-slate-500 text-sm">Manage and monitor all your recurring operations.</p>
        </div>
        <Button
          icon={Plus}
          onClick={() => { setEditingTask(null); setIsModalOpen(true); }}
          aria-label="Create new task"
        >
          New Task
        </Button>
      </div>

      {/* Status filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            aria-label={`Filter by status ${s}`}
            aria-pressed={statusFilter === s}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              statusFilter === s
                ? 'bg-primary-600 text-white shadow shadow-primary-500/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {s}
          </button>
        ))}
        {searchQuery && (
          <span className="text-xs text-slate-400 italic">
            Filtering: <span className="font-semibold text-primary-600">"{searchQuery}"</span>
          </span>
        )}
      </div>

      {/* Table Content Area */}
      {isLoading ? (
        <TableSkeleton rows={8} /> /* Section 8: TableSkeleton with 8 rows for tasks */
      ) : isError ? (
        <ErrorState 
          message={error instanceof Error ? error.message : 'Failed to load tasks'} 
          onRetry={refetch} 
        />
      ) : (
        <>
          <TaskTable
            tasks={tasks}
            onEdit={(task) => { setEditingTask(task); setIsModalOpen(true); }}
            onDelete={handleDelete}
            onToggle={handleToggle}
            onRun={handleRun}
          />
          {/* Pagination */}
          <div className="flex justify-between items-center px-1">
            <p className="text-sm text-slate-500">
              Showing <span className="font-bold text-slate-800 dark:text-white">{tasks.length}</span> tasks
              {tasksData?.totalElements ? ` of ${tasksData.totalElements}` : ''}
            </p>
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                size="sm" 
                disabled={currentPage === 0} 
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                aria-label="Previous page"
              >
                ← Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={(tasksData?.totalPages ?? 0) <= currentPage + 1}
                onClick={() => setCurrentPage((p) => p + 1)}
                aria-label="Next page"
              >
                Next →
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingTask(null); }}
        title={editingTask ? 'Edit Task' : 'Create New Task'}
      >
        <TaskForm
          initialData={editingTask}
          onSubmit={editingTask ? handleUpdate : handleCreate}
          isLoading={createTask.isPending || updateTask.isPending}
          onCancel={() => { setIsModalOpen(false); setEditingTask(null); }}
        />
      </Modal>
    </div>
  );
};

export default TasksPage;
