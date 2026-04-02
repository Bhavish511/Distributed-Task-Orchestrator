import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Button from '../common/Button';
import { Zap, Link as LinkIcon, Tag } from 'lucide-react';
import { useTasksList } from '../../hooks/useTasks';

interface Preset {
  label: string;
  value: string;
  desc: string;
}

const CRON_PRESETS: Preset[] = [
  { label: 'Every minute',  value: '0 * * * * ?',   desc: 'Runs every 60 seconds'       },
  { label: 'Every hour',    value: '0 0 * * * ?',   desc: 'Runs at the start of each hour' },
  { label: 'Every day',     value: '0 0 0 * * ?',   desc: 'Runs at midnight daily'       },
  { label: 'Every Monday',  value: '0 0 9 ? * MON', desc: 'Runs Monday mornings at 9 AM' },
  { label: 'Every month',   value: '0 0 1 1 * ?',   desc: 'Runs on the 1st of each month' },
];

const humanizeCron = (cron?: string): string => {
  const match = CRON_PRESETS.find((p) => p.value === cron);
  if (match) return match.desc;
  const parts = cron?.split(' ') || [];
  if (parts.length < 5) return 'Custom schedule';
  return `Custom: ${cron}`;
};

const taskSchema = z.object({
  taskName: z.string().min(3, 'Task name must be at least 3 characters'),
  cronExpression: z.string().min(5, 'Invalid cron expression'),
  description: z.string().optional(),
  payload: z.string().refine(
    (val) => { try { if (!val) return true; JSON.parse(val); return true; } catch { return false; } },
    'Must be a valid JSON object'
  ),
  parentTaskId: z.string().optional().nullable(),
  tags: z.string().optional().nullable(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

const inputCls = (hasError: boolean): string =>
  `w-full px-4 py-2.5 rounded-xl border ${
    hasError ? 'border-rose-500 focus:ring-rose-500/20' : 'border-slate-200 dark:border-slate-700'
  } bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 outline-none transition-all dark:text-slate-200`;

export interface TaskFormProps {
  initialData?: any;
  onSubmit: (data: TaskFormValues) => void;
  isLoading?: boolean;
  onCancel: () => void;
}

const TaskForm: React.FC<TaskFormProps> = ({ initialData, onSubmit, isLoading = false, onCancel }) => {
  const [showPresets, setShowPresets] = useState(false);

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: initialData || {
      taskName: '',
      cronExpression: '0 * * * * ?',
      description: '',
      payload: '{}',
      parentTaskId: '',
      tags: '',
    },
  });

  const { data: allTasks } = useTasksList();
  
  // Filter out current task from parent options to prevent self-circularity
  const parentOptions = allTasks?.filter(t => t.taskId !== initialData?.taskId) || [];

  const cronValue = watch('cronExpression');

  const handlePreset = (preset: Preset) => {
    setValue('cronExpression', preset.value, { shouldValidate: true });
    setShowPresets(false);
  };

  const formatPayload = () => {
    const raw = watch('payload');
    try {
      const parsed = JSON.parse(raw);
      setValue('payload', JSON.stringify(parsed, null, 2));
    } catch { /* ignore */ }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Task Name */}
      <div>
        <label htmlFor="taskName" className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">
          Task Name <span className="text-rose-500">*</span>
        </label>
        <input
          id="taskName"
          {...register('taskName')}
          className={inputCls(!!errors.taskName)}
          placeholder="e.g., Clean Temp Files"
          aria-invalid={!!errors.taskName}
        />
        {errors.taskName && <p className="text-rose-500 text-xs mt-1">{errors.taskName.message}</p>}
      </div>

      {/* Cron Expression */}
      <div>
        <label htmlFor="cronExpression" className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">
          Cron Expression <span className="text-rose-500">*</span>
        </label>
        <div className="flex gap-2">
          <input
            id="cronExpression"
            {...register('cronExpression')}
            className={`${inputCls(!!errors.cronExpression)} font-mono`}
            placeholder="* * * * * *"
            aria-invalid={!!errors.cronExpression}
          />
          <Button 
            type="button" 
            variant="secondary" 
            size="sm" 
            onClick={() => setShowPresets(!showPresets)}
            aria-label="Toggle cron presets selector"
            aria-expanded={showPresets}
          >
            Presets
          </Button>
        </div>

        {/* Human-readable preview */}
        {cronValue && (
          <p className="text-xs text-primary-600 dark:text-primary-400 mt-1.5 flex items-center gap-1">
            <Zap size={11} aria-hidden="true" />
            {humanizeCron(cronValue)}
          </p>
        )}

        {/* Presets dropdown */}
        {showPresets && (
          <div className="mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-10">
            {CRON_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => handlePreset(p)}
                aria-label={`Select preset ${p.label}`}
                className="w-full flex justify-between items-center px-4 py-3 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors text-left group"
              >
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-primary-600">{p.label}</span>
                <code className="text-[10px] text-slate-400 font-mono">{p.value}</code>
              </button>
            ))}
          </div>
        )}

        {errors.cronExpression && <p className="text-rose-500 text-xs mt-1">{errors.cronExpression.message}</p>}
      </div>
      
      {/* Parent Task Selection */}
      <div>
        <label htmlFor="parentTaskId" className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
          <LinkIcon size={14} className="text-slate-400" />
          Parent Task <span className="text-slate-400 font-normal text-xs">(optional - triggers this task on success)</span>
        </label>
        <select
          id="parentTaskId"
          {...register('parentTaskId')}
          className={inputCls(false)}
        >
          <option value="">None (Standalone)</option>
          {parentOptions.map((task) => (
            <option key={task.taskId} value={task.taskId}>
              {task.taskName} ({task.taskId.substring(0, 8)})
            </option>
          ))}
        </select>
        <p className="text-[10px] text-slate-500 mt-1 italic">
          If selected, this task will NOT run on its own schedule but will be triggered when the parent task completes successfully.
        </p>
      </div>

      {/* Tags */}
      <div>
        <label htmlFor="tags" className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
          <Tag size={14} className="text-slate-400" />
          Tags <span className="text-slate-400 font-normal text-xs">(comma separated)</span>
        </label>
        <input
          id="tags"
          {...register('tags')}
          className={inputCls(false)}
          placeholder="e.g., production, backend, high-priority"
        />
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">
          Description <span className="text-slate-400 font-normal text-xs">(optional)</span>
        </label>
        <textarea
          id="description"
          {...register('description')}
          rows={2}
          className={inputCls(false)}
          placeholder="What does this task do?"
        />
      </div>

      {/* JSON Payload */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="payload" className="text-sm font-bold text-slate-700 dark:text-slate-300">
            JSON Payload
          </label>
          <button 
            type="button" 
            onClick={formatPayload} 
            aria-label="Format JSON payload"
            className="text-xs text-primary-600 hover:underline"
          >
            Format JSON
          </button>
        </div>
        <textarea
          id="payload"
          {...register('payload')}
          rows={4}
          className={`${inputCls(!!errors.payload)} font-mono text-xs`}
          placeholder={'{\n  "key": "value"\n}'}
          aria-invalid={!!errors.payload}
        />
        {errors.payload && <p className="text-rose-500 text-xs mt-1">{errors.payload.message}</p>}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isLoading} aria-label="Cancel task edit">
          Cancel
        </Button>
        <Button type="submit" isLoading={isLoading} aria-label={initialData ? 'Update Task' : 'Create Task'}>
          {isLoading ? 'Saving...' : initialData ? 'Update Task' : 'Create Task'}
        </Button>
      </div>
    </form>
  );
};

export default TaskForm;
