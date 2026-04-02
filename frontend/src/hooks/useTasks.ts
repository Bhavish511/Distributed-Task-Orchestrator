import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '../api/client';
import toast from 'react-hot-toast';
import useTaskStore from '../store/taskStore';
import {
  ScheduledTask,
  TaskExecution,
  CreateTaskRequest,
  UpdateTaskRequest,
  PaginatedResponse,
  DashboardStats,
} from '../types/task.types';

// ── Tasks ────────────────────────────────────────────────────────────────
export const useTasks = (page: number = 0, size: number = 10) =>
  useQuery({
    queryKey: ['tasks', page, size],
    queryFn: async (): Promise<PaginatedResponse<ScheduledTask>> => {
      try {
        return await client.get(`/api/tasks?page=${page}&size=${size}`);
      } catch (err) {
        throw err;
      }
    },
  });

export const useTasksList = () =>
  useQuery({
    queryKey: ['tasks', 'list'],
    queryFn: async (): Promise<ScheduledTask[]> => {
      try {
        return await client.get('/api/tasks/list');
      } catch (err) {
        throw err;
      }
    },
  });

export const useTask = (id?: string) =>
  useQuery({
    queryKey: ['tasks', id],
    queryFn: async (): Promise<ScheduledTask> => {
      try {
        return await client.get(`/api/tasks/${id}`);
      } catch (err) {
        throw err;
      }
    },
    enabled: !!id,
  });

export const useCreateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (newTask: CreateTaskRequest): Promise<ScheduledTask> => {
      try {
        return await client.post('/api/tasks', newTask);
      } catch (err) {
        throw err;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task created successfully!');
    },
  });
};

export const useUpdateTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & UpdateTaskRequest): Promise<ScheduledTask> => {
      try {
        return await client.put(`/api/tasks/${id}`, updates);
      } catch (err) {
        throw err;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task updated successfully!');
    },
  });
};

export const useToggleTaskStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<ScheduledTask> => {
      try {
        return await client.patch(`/api/tasks/${id}/status`);
      } catch (err) {
        throw err;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task status updated.');
    },
  });
};

export const useDeleteTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      try {
        await client.delete(`/api/tasks/${id}`);
      } catch (err) {
        throw err;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task deleted.');
    },
  });
};

export const useRunTask = () => {
  const qc = useQueryClient();
  return useMutation({
    // Section 1: Fixed manual trigger endpoint to /trigger instead of /run
    mutationFn: async (id: string): Promise<void> => {
      try {
        await client.post(`/api/tasks/${id}/trigger`);
      } catch (err) {
        throw err;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['executions'] });
      toast.success('Task triggered successfully!');
    },
    onError: () => {
      // Replaced console.log with proper error tracking via toast, but our interceptor already does this.
      // So this onError is optional, but leaving it for explicit fallback.
    },
  });
};

// ── Stats ────────────────────────────────────────────────────────────────
export const useStats = () => {
  // Section 4: Read pollingInterval from Zustand store
  const pollingInterval = useTaskStore((state) => state.pollingInterval);

  return useQuery({
    queryKey: ['stats'],
    // Section 1: Fixed dashboard stats endpoint to /api/dashboard/stats
    queryFn: async (): Promise<DashboardStats> => {
      try {
        return await client.get('/api/dashboard/stats');
      } catch (err) {
        throw err;
      }
    },
    refetchInterval: pollingInterval,
  });
};

// ── Executions ───────────────────────────────────────────────────────────
export const useTaskExecutions = (taskId?: string, page: number = 0, size: number = 10) =>
  useQuery({
    queryKey: ['executions', taskId, page, size],
    queryFn: async (): Promise<PaginatedResponse<TaskExecution>> => {
      try {
        return await client.get(`/api/tasks/${taskId}/executions?page=${page}&size=${size}`);
      } catch (err) {
        throw err;
      }
    },
    enabled: !!taskId,
  });

export const useTaskChildren = (id?: string) =>
  useQuery({
    queryKey: ['tasks', id, 'children'],
    queryFn: async (): Promise<ScheduledTask[]> => {
      try {
        return await client.get(`/api/tasks/${id}/children`);
      } catch (err) {
        throw err;
      }
    },
    enabled: !!id,
  });

export const useAllExecutions = (page: number = 0, size: number = 20) =>
  useQuery({
    queryKey: ['executions', 'all', page, size],
    queryFn: async (): Promise<PaginatedResponse<TaskExecution>> => {
      try {
        return await client.get(`/api/executions?page=${page}&size=${size}`);
      } catch (err) {
        throw err;
      }
    },
  });

// ── Health ───────────────────────────────────────────────────────────────
export const useApiHealth = () =>
  useQuery({
    queryKey: ['health'],
    queryFn: async (): Promise<any> => {
      try {
        return await client.get('/actuator/health');
      } catch (err) {
        throw err;
      }
    },
    refetchInterval: 15000,
    retry: 1,
    meta: { suppressErrorToast: true },
  });
