export type ExecutionStatus = 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED' | 'SUCCESS' | 'RUNNING';

export type TaskStatus = 'ACTIVE' | 'PAUSED' | 'RUNNING' | 'ERROR' | 'SCHEDULED';

export interface ScheduledTask {
  taskId: string;
  taskName: string;
  cronExpression: string;
  description?: string;
  status: TaskStatus;
  payload: string;
  parentTaskId?: string | null;
  tags?: string | null;
  lastExecutionAt?: string | null;
  nextRunAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskExecution {
  executionId: string;
  taskId: string;
  taskName?: string;
  status: ExecutionStatus;
  startTime: string;
  endTime?: string | null;
  duration?: number | null;
  nodeId?: string | null;
  error?: string | null;
}

export interface CreateTaskRequest {
  taskName: string;
  cronExpression: string;
  description?: string;
  payload: string;
  parentTaskId?: string | null;
  tags?: string | null;
}

export interface UpdateTaskRequest {
  taskName?: string;
  cronExpression?: string;
  description?: string;
  payload?: string;
  status?: TaskStatus;
  parentTaskId?: string | null;
  tags?: string | null;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  numberOfElements: number;
}

export interface ExecutionsByDay {
  date: string;
  success: number;
  failed: number;
}

export interface DashboardStats {
  totalTasks: number;
  successful: number;
  failed: number;
  runningNow: number;
  successRate: number;
  activeNodes: number;
  uptimeHours: number;
  executionsByDay: ExecutionsByDay[];
}

export interface ExecutionUpdateMessage {
  executionId: string;
  taskId: string;
  taskName: string;
  status: ExecutionStatus;
  duration?: number | null;
  timestamp: string;
  nodeId?: string | null;
}

export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

export interface StoreState {
  isDark: boolean;
  toggleDark: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  liveUpdates: ExecutionUpdateMessage[];
  addLiveUpdate: (update: ExecutionUpdateMessage) => void;
  clearLiveUpdates: () => void;
  apiBaseUrl: string;
  setApiBaseUrl: (url: string) => void;
  wsBaseUrl: string;
  setWsBaseUrl: (url: string) => void;
  pollingInterval: number;
  setPollingInterval: (ms: number) => void;
  token: string | null;
  setToken: (token: string | null) => void;
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
}
