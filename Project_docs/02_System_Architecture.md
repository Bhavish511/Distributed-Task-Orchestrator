# 02 — System Architecture

## 1. High-Level Overview

```
┌────────────────────────────────────────────────────────────────┐
│                    BROWSER (React SPA)                         │
│                                                                │
│  ┌────────────┐  ┌─────────────┐  ┌──────────────────────┐   │
│  │   Pages    │  │  Components │  │   State & Data       │   │
│  │ Dashboard  │  │ TaskTable   │  │ TanStack Query       │   │
│  │ Tasks      │  │ TaskForm    │  │ (server state cache)  │   │
│  │ TaskDetail │  │ DependGraph │  │ Zustand              │   │
│  │ History    │  │ StatsGrid   │  │ (UI state persist)   │   │
│  │ Settings   │  │ LiveFeed    │  └──────────────────────┘   │
│  └────────────┘  └─────────────┘                              │
└───────────┬───────────────────────────────┬────────────────────┘
            │ REST / HTTP (Axios)            │ WebSocket (STOMP/SockJS)
            ▼                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SPRING BOOT APPLICATION (:8080)              │
│                                                                 │
│  ┌─────────────────┐  ┌──────────────────┐  ┌───────────────┐  │
│  │  REST Layer     │  │  Service Layer   │  │  Job Layer    │  │
│  │ AuthController  │  │  TaskService     │  │ TaskExecution │  │
│  │ TaskController  │  │  (CRUD, sched,   │  │ Job (Quartz)  │  │
│  │ DashboardCtrl   │  │   dep chain)     │  │ - Retry (3x)  │  │
│  │ ExecutionCtrl   │  └──────────────────┘  │ - WebSocket   │  │
│  └─────────────────┘                        │   broadcast   │  │
│                                             └───────────────┘  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Security Layer                                           │  │
│  │  Spring Security + AuthTokenFilter + JwtUtils             │  │
│  └───────────────────────────────────────────────────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │ JDBC / JPA
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     POSTGRESQL DATABASE                         │
│                                                                 │
│  users          scheduled_tasks     task_executions             │
│  quartz_*       (10+ Quartz tables automatically created)       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. Component Interactions

### 2.1 Task Creation Flow
```
User fills TaskForm
      │
      ▼
POST /api/tasks ──► TaskController.createTask()
                          │
                          ▼
                    TaskService.createTask()
                    ├── Validate Cron expression
                    ├── Check circular dependency
                    ├── Save ScheduledTask to DB (JPA)
                    ├── scheduleJob() → Quartz Scheduler
                    └── updateNextRunTime() → save nextRunAt
                          │
                          ▼
                   HTTP 200: ScheduledTask JSON
                          │
                          ▼
               TanStack Query invalidates cache
               → Task table re-renders
```

### 2.2 Scheduled Execution Flow
```
Quartz fires CronTrigger at scheduled time
      │
      ▼
TaskExecutionJob.executeInternal()
      ├── Load ScheduledTask from DB
      ├── Create TaskExecution (RUNNING) → save to DB
      ├── Broadcast RUNNING event over WebSocket
      ├── simulateWork() ← up to 3 retries
      │     ├── SUCCESS → update execution (SUCCESS), save
      │     │         └── taskService.triggerChildTasks()
      │     │               └── For each child task → triggerTask()
      │     └── FAILED → update execution (FAILED), retry after 2s
      ├── Update task.lastExecutionAt
      └── Broadcast final status over WebSocket
```

### 2.3 Real-time WebSocket Flow
```
Frontend (useWebSocket hook)
      │
      ▼
SockJS connects to ws://localhost:8080/ws
      │
      ▼
STOMP client subscribes to /topic/executions
      │
      ▼                    ◄─── TaskExecutionJob broadcasts
Receives JSON message           via WebSocketNotificationService
      │                         → simpMessagingTemplate
      ▼                           .convertAndSend()
Zustand.addLiveUpdate(event)
      │
      ▼
LiveFeed component re-renders instantly

```

### 2.4 Authentication Flow
```
User submits login form
      │
      ▼
POST /api/auth/login
      │
      ▼
AuthController → AuthenticationManager.authenticate()
      │
      ▼
UserDetailsServiceImpl.loadUserByUsername()
      │ (load from users table, verify bcrypt password)
      ▼
JwtUtils.generateJwtToken() → HS256 signed JWT (24h TTL)
      │
      ▼
HTTP 200: { token, id, username, email, role }
      │
      ▼
Frontend stores token in localStorage
      │
      ▼
Every subsequent request:
Authorization: Bearer <token>
      │
      ▼
AuthTokenFilter (OncePerRequestFilter)
      ├── Parse Bearer token
      ├── JwtUtils.validateJwtToken()
      ├── Load UserDetails
      └── Set SecurityContextHolder
```

---

## 3. Package Structure

### Backend (`com.orchestrator.backend`)
```
backend/
└── src/main/java/com/orchestrator/backend/
    ├── BackendApplication.java          # Spring Boot entry point
    ├── config/
    │   ├── CorsConfig.java              # CORS: allow all origins (dev)
    │   ├── WebSocketConfig.java         # STOMP endpoint at /ws
    │   └── DummyDataInitializer.java    # Seeds 2 sample tasks on boot
    ├── controller/
    │   ├── AuthController.java          # POST /api/auth/login|register
    │   ├── TaskController.java          # CRUD + trigger + children
    │   ├── DashboardController.java     # GET /api/dashboard/stats
    │   └── ExecutionController.java     # GET /api/executions
    ├── service/
    │   ├── TaskService.java             # Business logic, Quartz scheduling
    │   └── WebSocketNotificationService.java  # STOMP broadcast helper
    ├── job/
    │   └── TaskExecutionJob.java        # Quartz job: execute + retry + chain
    ├── model/
    │   ├── ScheduledTask.java           # Task entity (@Entity)
    │   ├── TaskExecution.java           # Execution record (@Entity)
    │   ├── User.java                    # User entity
    │   ├── TaskStatus.java              # Enum: ACTIVE, PAUSED
    │   ├── ExecutionStatus.java         # Enum: RUNNING, SUCCESS, FAILED
    │   └── Role.java                    # Enum: ROLE_ADMIN, ROLE_USER
    ├── repository/
    │   ├── ScheduledTaskRepository.java # JpaRepository<ScheduledTask, UUID>
    │   ├── TaskExecutionRepository.java # Custom @Query for node counting
    │   └── UserRepository.java          # existsByUsername/Email
    ├── dto/
    │   ├── CreateTaskRequest.java       # Request body for create/update
    │   ├── DashboardStats.java          # Response body for /dashboard/stats
    │   ├── LoginRequest.java            # { username, password }
    │   ├── SignupRequest.java           # { username, email, password }
    │   └── JwtResponse.java             # { token, id, username, email, role }
    ├── exception/
    │   ├── GlobalExceptionHandler.java  # @RestControllerAdvice
    │   └── ErrorResponse.java           # Standardized error body
    └── security/
        ├── jwt/
        │   ├── AuthTokenFilter.java     # OncePerRequestFilter
        │   └── JwtUtils.java            # Generate/validate/parse JWT
        └── services/
            ├── UserDetailsImpl.java     # Spring Security UserDetails adapter
            └── UserDetailsServiceImpl.java  # Loads user from DB
```

### Frontend (`frontend/src`)
```
frontend/src/
├── main.tsx                   # App bootstrap: QueryClient, Router, Providers
├── App.tsx                    # Route definitions, Toaster setup
├── index.css                  # Base styles, animations, scrollbar
├── api/
│   └── client.ts              # Axios instance, interceptors, dynamic baseURL
├── store/
│   └── taskStore.ts           # Zustand: dark mode, search, settings
├── hooks/
│   ├── useTasks.ts            # All TanStack Query hooks
│   └── useWebSocket.ts        # STOMP/SockJS connection + subscription
├── types/
│   └── index.ts               # TypeScript interfaces (Task, Execution, etc.)
├── components/
│   ├── common/                # Button, Badge, Modal, Spinner, Skeleton, ErrorBoundary
│   ├── layout/                # AppShell, Sidebar, TopBar
│   ├── dashboard/             # StatsGrid, ActivityChart, LiveFeed
│   └── tasks/                 # TaskTable, TaskForm, TaskStatusBadge, DependencyGraph
└── pages/
    ├── LoginPage.tsx
    ├── RegisterPage.tsx
    ├── DashboardPage.tsx
    ├── TasksPage.tsx
    ├── TaskDetailPage.tsx
    ├── HistoryPage.tsx
    ├── SettingsPage.tsx
    └── NotFoundPage.tsx
```

---

## 4. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| `Scheduler` bean from Spring Quartz (not `@Scheduled`) | Jobs persist in DB, survive restarts, support clustering |
| `ddl-auto: create` in dev | Schema auto-generated from JPA annotations on each restart |
| `storeDurably(true)` on Quartz jobs | Jobs remain in the store even without an active trigger |
| `OncePerRequestFilter` for JWT | Ensures each request is authenticated exactly once |
| TanStack Query for all API calls | Automatic caching, deduplication, background refetch, no manual loading state |
| Zustand with `persist` middleware | Dark mode and settings survive page refresh without a backend call |
| `UUID` primary keys | No sequential ID guessing attacks; safe for distributed generation |
