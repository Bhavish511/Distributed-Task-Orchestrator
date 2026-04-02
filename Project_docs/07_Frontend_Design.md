# 07 — Frontend Design

## Overview

The frontend is a **React 18 + TypeScript** Single-Page Application built with **Vite 5**. It communicates exclusively with the backend via REST (Axios) and WebSocket (STOMP/SockJS). All state is managed by two libraries:

- **TanStack Query** — server state (tasks, executions, stats)
- **Zustand** — UI state (dark mode, search, settings, live feed)

---

## 1. Routing Structure

Defined in `App.tsx` using **React Router DOM v6**:

```
/                     →  Redirect to /dashboard
/login                →  LoginPage
/register             →  RegisterPage
/dashboard            →  DashboardPage       (requires auth)
/tasks                →  TasksPage           (requires auth)
/tasks/:id            →  TaskDetailPage      (requires auth)
/history              →  HistoryPage         (requires auth)
/settings             →  SettingsPage        (requires auth)
*                     →  NotFoundPage
```

Protected routes check for a JWT token in `localStorage`. If absent, the user is redirected to `/login`.

---

## 2. Page Components

### `LoginPage.tsx`
- Username + Password form with `react-hook-form`
- On success: stores `{ token, username }` to `localStorage`, navigates to `/dashboard`
- Link to `RegisterPage`

### `RegisterPage.tsx`
- Username + Email + Password form
- Calls `POST /api/auth/register`, then auto-logs-in
- Validation: min 3 char username, valid email, min 6 char password

### `DashboardPage.tsx`
Composes three dashboard components:
- `StatsGrid` — 7 KPI cards
- `ActivityChart` — execution trend chart
- `LiveFeed` — real-time WebSocket event feed

### `TasksPage.tsx`
- Renders `TaskTable` with full CRUD
- Hosts `Modal` containing `TaskForm` for create/edit
- Search box feeds `searchQuery` into Zustand store
- Status filter chips (ALL / ACTIVE / PAUSED / RUNNING)

### `TaskDetailPage.tsx`
Deep-dive view for a single task:
- Header: task name, status badge, Run Now button
- 4 info cards: Cron, Next Run, Last Success, Task ID
- `DependencyGraph` component (visual DAG)
- Paginated `Execution History` table
- JSON `Payload` display panel

### `HistoryPage.tsx`
- System-wide execution history table (all tasks)
- Filters: text search (task name / node ID) + status chips
- Paginated

### `SettingsPage.tsx`
- API Base URL and WebSocket URL (saved to Zustand + localStorage)
- Polling interval selector (10s / 30s / 1min / 5min)
- Dark mode toggle
- App version info

### `NotFoundPage.tsx`
- 404 styled page with "Back to Dashboard" link

---

## 3. Component Hierarchy

```
App
└── AppShell (layout wrapper)
    ├── Sidebar
    │   ├── Logo
    │   ├── Navigation links (Dashboard, Tasks, History)
    │   └── New Task shortcut
    ├── TopBar
    │   ├── Search input  ──► Zustand.setSearchQuery()
    │   ├── Dark mode toggle
    │   ├── Health indicator (🟢/🔴)
    │   └── User info + Logout
    └── <Outlet /> (page content)
        │
        ├── DashboardPage
        │   ├── StatsGrid
        │   │   └── StatCard × 7
        │   ├── ActivityChart (Recharts AreaChart/BarChart)
        │   └── LiveFeed
        │       └── LiveFeedItem × N
        │
        ├── TasksPage
        │   ├── TaskTable
        │   │   ├── TaskStatusBadge
        │   │   └── Action buttons (Trigger, Toggle, Edit, Delete)
        │   └── Modal → TaskForm
        │       ├── Cron input + Presets dropdown
        │       ├── Parent Task select (dropdown)
        │       ├── Tags input
        │       └── JSON Payload textarea
        │
        ├── TaskDetailPage
        │   ├── Detail cards (4)
        │   ├── DependencyGraph (custom SVG)
        │   ├── ExecutionHistoryTable
        │   └── PayloadPanel
        │
        ├── HistoryPage
        │   └── ExecutionTable (paginated)
        │
        └── SettingsPage
            ├── ConnectionSettings
            ├── AppearanceSettings
            └── AboutSection
```

---

## 4. State Management

### TanStack Query (Server State)

All API data goes through TanStack Query hooks defined in `hooks/useTasks.ts`:

| Hook | Query Key | Endpoint | Stale Time |
|------|-----------|----------|-----------|
| `useTasksList()` | `['tasks', page, size]` | `GET /api/tasks` | 30s |
| `useAllTasks()` | `['tasks', 'all']` | `GET /api/tasks/list` | 30s |
| `useTask(id)` | `['tasks', id]` | `GET /api/tasks/{id}` | 30s |
| `useTaskChildren(id)` | `['tasks', id, 'children']` | `GET /api/tasks/{id}/children` | 30s |
| `useDashboardStats()` | `['stats']` | `GET /api/dashboard/stats` | pollingInterval |
| `useAllExecutions()` | `['executions', 'all', p, s]` | `GET /api/executions` | 30s |
| `useTaskExecutions(id)` | `['executions', id, p, s]` | `GET /api/tasks/{id}/executions` | 30s |
| `useApiHealth()` | `['health']` | `GET /actuator/health` | 15s |

**Mutations** (invalidate relevant queries on success):
- `useCreateTask()` → invalidates `['tasks']`, `['stats']`
- `useUpdateTask()` → invalidates `['tasks']`, `['tasks', id]`
- `useDeleteTask()` → invalidates `['tasks']`, `['stats']`
- `useToggleTask()` → invalidates `['tasks']`, `['tasks', id]`
- `useTriggerTask()` → invalidates `['executions']`, `['stats']`

### Zustand Store (`store/taskStore.ts`)

Persisted to `localStorage` as `orchestrator-ui`:

```typescript
interface TaskStore {
  // UI State
  isDark: boolean;
  toggleDark: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  statusFilter: string;
  setStatusFilter: (s: string) => void;

  // WebSocket / Live Feed
  liveUpdates: ExecutionEvent[];
  addLiveUpdate: (event: ExecutionEvent) => void;
  clearLiveUpdates: () => void;

  // Settings (persisted)
  apiBaseUrl: string;
  wsBaseUrl: string;
  pollingInterval: number;
  setApiBaseUrl: (url: string) => void;
  setWsBaseUrl: (url: string) => void;
  setPollingInterval: (ms: number) => void;
}
```

---

## 5. HTTP Client (`api/client.ts`)

Axios instance with:
- **Dynamic baseURL**: reads `apiBaseUrl` from Zustand store on each request
- **Request interceptor**: injects `Authorization: Bearer <token>` from localStorage
- **Response interceptor**: shows toast on error, handles 401 redirects to `/login`

---

## 6. WebSocket Hook (`hooks/useWebSocket.ts`)

```typescript
// On Dashboard mount:
const client = new Client({
  webSocketFactory: () => new SockJS(`${wsBaseUrl}/ws?token=${jwt}`),
  onConnect: () => {
    client.subscribe('/topic/executions', (message) => {
      const event = JSON.parse(message.body);
      addLiveUpdate(event);       // → Zustand
    });
  }
});
client.activate();

// On unmount:
return () => client.deactivate();
```

Max 50 events in the feed (FIFO — oldest dropped).

---

## 7. DependencyGraph Component

Custom SVG-based visualization in `components/tasks/DependencyGraph.tsx`:

```
┌──────────────────────────────────────────────┐
│          ROOT TASK (NO ANCESTORS)            │
│                                              │
│          ┌─────────────────────┐             │
│          │  CURRENT NODE       │             │  ← highlighted box
│          │  ⚡ Task_A          │             │
│          └─────────────────────┘             │
│                     │                        │
│                     ▼ (green arrow)           │
│                                              │
│              ⚡ Task_B                       │  ← child node (clickable)
│              0 * * * * ?                     │
└──────────────────────────────────────────────┘
```

**Data source:** Calls `GET /api/tasks/{id}/children` for downstream nodes.  
**Navigation:** Clicking a child node routes to its detail page.  
**Ancestor label:** Shows "ROOT TASK (NO ANCESTORS)" if `parentTaskId` is null.

---

## 8. Dark Mode

- Controlled by `isDark` in Zustand
- Toggle sets `document.documentElement.classList.toggle('dark')`
- Tailwind uses `darkMode: 'class'` strategy
- Persisted to `localStorage` — survives page refresh
- All components use `dark:` Tailwind variants

---

## 9. Common Components

| Component | Key Props | Description |
|-----------|-----------|-------------|
| `Button` | `variant`, `size`, `isLoading` | primary / secondary / ghost / danger |
| `Badge` | `variant` | success / danger / warning / info / neutral |
| `Modal` | `isOpen`, `onClose`, `title`, `size` | Escape to close, ARIA compliant |
| `Spinner` | `size` | Animated ring (sm/md/lg) |
| `CardSkeleton` | — | Pulsing card placeholder |
| `TableSkeleton` | `rows` | Pulsing table row placeholders |
| `ErrorBoundary` | — | Catches React render errors, shows fallback UI |
| `ErrorState` | `message`, `onRetry` | Empty state for fetch failures |
