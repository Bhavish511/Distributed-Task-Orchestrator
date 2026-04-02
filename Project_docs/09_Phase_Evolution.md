# 09 — Phase Evolution

This document chronicles the evolution of the Distributed Task Orchestrator through two development phases, showing exactly what was added in each phase and why.

---

## Phase 1 — Core Stability

**Theme:** Build a fully functional, production-stable scheduling and monitoring system.

### Goals
- Users can register, log in, and be authenticated via JWT
- Operators can create, edit, delete, pause, and trigger tasks
- Quartz Scheduler reliably fires cron jobs and records executions
- Real-time WebSocket feed shows live execution events
- Dashboard gives a numeric overview of the system

### Deliverables

#### Backend

| Component | What was built |
|-----------|---------------|
| `User`, `Role` entities | User model with BCrypt password + ROLE_ADMIN |
| `ScheduledTask` entity | Core task entity with cron, status, payload, parentTaskId |
| `TaskExecution` entity | Execution audit record (RUNNING/SUCCESS/FAILED, duration, nodeId, retryCount) |
| `AuthController` | `/api/auth/register` and `/api/auth/login` |
| `TaskController` | Full CRUD + toggle status + manual trigger + execution history |
| `DashboardController` | `/api/dashboard/stats` with 5 KPI values |
| `ExecutionController` | System-wide paginated execution log |
| `TaskService` | Cron validation, Quartz job management, parent-child trigger chain |
| `TaskExecutionJob` | Quartz job with 3-retry logic, WebSocket broadcast, child task chaining |
| `WebSocketNotificationService` | STOMP broadcast helper |
| `JwtUtils` + `AuthTokenFilter` | JWT generation, validation, and request filtering |
| `GlobalExceptionHandler` | Standardized error responses |
| `WebSocketConfig` | STOMP endpoint at `/ws` with SockJS |
| `CorsConfig` | Open CORS for development |
| `DummyDataInitializer` | Seeds 2 sample tasks on boot |

#### Frontend

| Component | What was built |
|-----------|---------------|
| `LoginPage` + `RegisterPage` | Auth forms with JWT storage |
| `AppShell`, `Sidebar`, `TopBar` | Full navigation layout |
| `DashboardPage` | Composed dashboard with StatsGrid, ActivityChart, LiveFeed |
| `TasksPage` | Task table with full CRUD + modal form |
| `TaskDetailPage` | Per-task detail: info cards, execution history, payload panel |
| `HistoryPage` | System-wide paginated execution log |
| `SettingsPage` | API URL, polling interval, dark mode |
| `TaskForm` | Cron presets, JSON payload formatter, validation |
| `useWebSocket` hook | SockJS/STOMP connection, live feed updates |
| All `common/` components | Button, Badge, Modal, Spinner, CardSkeleton, ErrorBoundary |

#### Issues Fixed in Phase 1
- **Quartz cron validation**: Enforced 6-field format (with seconds) using `CronExpression.isValidExpression()`
- **Job durability**: Added `storeDurably(true)` to prevent orphaned jobs
- **Manual trigger for paused tasks**: Created temporary one-shot trigger for tasks not in the active Quartz registry
- **Circular dependency loop**: Added `validateCircularDependency()` to walk the full parent chain

---

## Phase 2 — Visualization & Organization

**Theme:** Make the system intelligent, observable, and navigable at scale.

### Goals
- Operators can see how tasks relate to each other visually
- Tasks can be labeled and filtered by tags
- Dashboard shows cluster-level health (active nodes)
- Parent task success reliably propagates to children

### Deliverables

#### Backend Changes

| File | Change |
|------|--------|
| `ScheduledTask.java` | Added `@Column(length = 500) private String tags` field + getter/setter |
| `TaskExecutionRepository.java` | Added `@Query("SELECT COUNT(DISTINCT e.nodeId)...") countActiveNodesAfter()` |
| `DashboardController.java` | Integrated `activeNodes` and `uptimeHours` into `DashboardStats` response |
| `CreateTaskRequest.java` | Added `tags` field to the request DTO |
| `DashboardStats.java` | Added `activeNodes` (long) and `uptimeHours` (int) fields |
| `TaskController.java` | Added `GET /api/tasks/{id}/children` endpoint |
| `TaskService.java` | `createTask()` and `updateTask()` now save tags; circular dependency validation hardened |

#### Frontend Changes

| File | Change |
|------|--------|
| `DependencyGraph.tsx` | **NEW** — custom SVG component rendering parent-child DAG |
| `TaskDetailPage.tsx` | Integrated `DependencyGraph` and `useTaskChildren` hook |
| `TaskForm.tsx` | Added **Parent Task** dropdown (`parentTaskId`) and **Tags** input field |
| `TaskTable.tsx` | Added tag badge pills on each task row |
| `TasksPage.tsx` | Search now filters by both `taskName` AND `tags` |
| `StatsGrid.tsx` | Expanded to 7 cards: added **Active Nodes** and **System Uptime** |
| `useTasks.ts` | Added `useTaskChildren(id)` and `useAllTasks()` hooks |

### Phase 2 Feature Highlights

#### Visual Dependency Graph
The most visually complex feature. Uses a custom SVG layout:
- Reads `parentTaskId` from the current task to determine ancestry
- Calls `GET /api/tasks/{id}/children` to find downstream dependents  
- Renders boxes connected by green arrows in a vertical hierarchy
- Highlights current node with a distinct "CURRENT NODE" label
- Child nodes are clickable, routing to their detail page

#### Task Tagging
Simple but powerful organization tool:
- Tags stored as a `VARCHAR(500)` comma-separated string (e.g. `"v1, core, nightly"`)
- No separate join table — kept simple for this project scope
- Frontend splits on commas to render individual badge pills
- Search in `TasksPage` checks if any tag includes the search query

#### Active Node Counting
```sql
SELECT COUNT(DISTINCT e.nodeId) 
FROM TaskExecution e 
WHERE e.startTime > :after  -- last 1 hour
```
Shows cluster health: how many distinct worker nodes have reported executions recently.

#### Failure Propagation Safety
The `TaskExecutionJob` only calls `taskService.triggerChildTasks(taskId)` inside the `SUCCESS` branch — child tasks are never triggered if the parent fails, even after retries are exhausted.

---

## Feature Comparison

| Feature | Phase 1 | Phase 2 |
|---------|---------|---------|
| JWT Auth | ✅ | ✅ |
| Task CRUD | ✅ | ✅ |
| Cron Scheduling | ✅ | ✅ |
| Execution History | ✅ | ✅ |
| WebSocket Live Feed | ✅ | ✅ |
| Retry Logic (3x) | ✅ | ✅ |
| Dashboard KPIs (5) | ✅ | → expanded |
| Dashboard KPIs (7) | — | ✅ |
| Task Tagging | — | ✅ |
| Tag-based Search | — | ✅ |
| Parent-Child Dependency | — | ✅ |
| Dependency DAG Graph | — | ✅ |
| Active Node Count | — | ✅ |
| Circular Dep. Prevention | — | ✅ |
| Failure Propagation Safety | — | ✅ |
