import React from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Trash2, Play, Pause, Zap, Link as LinkIcon } from 'lucide-react';
import TaskStatusBadge from './TaskStatusBadge';
import Button from '../common/Button';
import { format } from 'date-fns';
import { ScheduledTask } from '../../types/task.types';

export interface TaskTableProps {
  tasks: ScheduledTask[];
  onEdit: (task: ScheduledTask) => void;
  onDelete: (id: string) => void;
  onToggle: (task: ScheduledTask) => void;
  onRun?: (id: string) => void;
}

const TaskTable: React.FC<TaskTableProps> = ({ tasks, onEdit, onDelete, onToggle, onRun }) => {
  return (
    <div className="glass-card rounded-3xl overflow-hidden animate-in">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white/5 border-b border-white/10">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Task Info</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Schedule</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Last Run</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {tasks.map((task) => (
              <tr key={task.taskId} className="hover:bg-white/[0.03] transition-all duration-300 group">
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/tasks/${task.taskId}`}
                        aria-label={`View details for ${task.taskName}`}
                        className="font-bold text-lg text-white group-hover:text-indigo-400 transition-colors"
                      >
                        {task.taskName}
                      </Link>
                      {task.parentTaskId && (
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] text-blue-400 font-medium whitespace-nowrap">
                          <LinkIcon size={10} aria-hidden="true" />
                          Dependent
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-slate-400 truncate max-w-[300px] mt-0.5">
                      {task.description || 'No description available for this task.'}
                    </span>
                    {task.tags && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {task.tags.split(',').map((tag) => (
                          <span 
                            key={tag} 
                            className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-500 font-bold uppercase tracking-tight"
                          >
                            {tag.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1.5">
                    <code className="text-xs bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-xl text-indigo-300 font-mono w-fit">
                      {task.cronExpression}
                    </code>
                    <span className="text-[10px] text-slate-400">UTC Timezone</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <TaskStatusBadge status={task.status} />
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    {task.lastExecutionAt ? format(new Date(task.lastExecutionAt), 'MMM d, HH:mm') : 'Never'}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRun && onRun(task.taskId)}
                      icon={Zap}
                      aria-label={`Run ${task.taskName} now`}
                      title="Run Now"
                      className="text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:text-amber-600"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onToggle(task)}
                      icon={task.status === 'PAUSED' ? Play : Pause}
                      aria-label={task.status === 'PAUSED' ? `Activate ${task.taskName}` : `Pause ${task.taskName}`}
                      title={task.status === 'PAUSED' ? 'Activate' : 'Pause'}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(task)}
                      icon={Edit2}
                      aria-label={`Edit ${task.taskName}`}
                      title="Edit"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(task.taskId)}
                      className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-600"
                      icon={Trash2}
                      aria-label={`Delete ${task.taskName}`}
                      title="Delete"
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {tasks.length === 0 && (
        <div className="p-16 text-center">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Zap size={28} className="text-slate-400" aria-hidden="true" />
          </div>
          <p className="font-semibold text-slate-600 dark:text-slate-400">No tasks found</p>
          <p className="text-sm text-slate-400 mt-1">Create your first scheduled task to get started!</p>
        </div>
      )}
    </div>
  );
};

export default TaskTable;
