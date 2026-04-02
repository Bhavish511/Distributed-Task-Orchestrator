# Distributed Task Orchestrator - Master Project Document

> A comprehensive, all-in-one technical reference for the Distributed Task Orchestrator. This document consolidates the project's purpose, architecture, API, database, and operational characteristics into a single view.

---

## 1. Project Synopsis

The **Distributed Task Orchestrator** is a robust, full-stack platform designed to automate, manage, and monitor recurring background jobs in distributed environments. It solves the operational challenge of distributed job execution by providing:
1.  **Reliable Scheduling:** Powered by Quartz, ensuring jobs survive application restarts and execute exactly as defined by POSIX-style cron expressions.
2.  **Visual Dependency Management:** Allowing operators to define Parent->Child task relationships and visualize these dependencies as Directed Acyclic Graphs (DAGs).
3.  **Real-Time Observability:** Streaming execution events (Start, Success, Failure) to a React frontend dashboard via WebSockets.
4.  **Audit & Resilience:** Recording every execution attempt, duration, and worker node ID, coupled with automatic retry mechanisms on failure.

**Tech Stack:**
*   **Backend:** Java 21, Spring Boot 3, Spring Security (JWT), Quartz Scheduler
*   **Database:** PostgreSQL 15, Spring Data JPA / Hibernate
*   **Real-time:** Spring WebSocket (STOMP via SockJS)
*   **Frontend:** React 18, Vite 5, TypeScript, TanStack Query, Zustand, Tailwind CSS 3
*   **Visualization:** Recharts, Custom SVG Data-Driven Graphs

---

## 2. System Architecture

The system follows a decoupled, client-server architecture.

### Decoupled Operations
1.  **Frontend (SPA):** A static React application serving as the control plane. It contains zero business logic regarding task execution constraints; it acts purely as a command issuer and a telemetry visualizer.
2.  **Backend (API & Engine):** A stateful Spring Boot application. It exposes a REST API for management operations and embeds the Quartz engine to execute background threads based on the persistent schedule.

### Data Flow Summaries
*   **Management Data Flow:** React Client -> HTTP POST/PUT (JWT Auth) -> Spring Controller -> Spring Service -> Validation (Circular DAG check) -> JPA DB Save -> Quartz Job Registry Update.
*   **Execution Data Flow:** Quartz Trigger Fires -> `TaskExecutionJob` executes -> Creates `TaskExecution` DB row (RUNNING) -> Broadcasts over WebSocket -> Simulates Work -> Updates `TaskExecution` DB row (SUCCESS/FAIL) -> Broadcasts over WebSocket -> Triggers dependents (if Success).

---

## 3. Database Schema

Managed primarily by Spring Data JPA alongside internal Quartz tables.

### 3.1 `users`
Accounts permitted to access the dashboard API.
*   **PK:** `id` (UUID)
*   **Fields:** `username` (UNIQUE), `email` (UNIQUE), `password` (BCrypt hash), `role` (e.g., `ROLE_ADMIN`)

### 3.2 `scheduled_tasks`
The central registry or configuration for what *should* run.
*   **PK:** `task_id` (UUID)
*   **Fields:** `task_name`, `cron_expression`, `status` (ACTIVE/PAUSED), `payload` (JSON text), `tags` (string).
*   **DAG Link:** `parent_task_id` (Self-referencing FK to `task_id`). If populated, this task fires immediately after the parent succeeds, regardless of schedule.
*   **Metadata:** `last_execution_at`, `next_run_at`.

### 3.3 `task_executions`
The immutable audit log of what *actually* ran.
*   **PK:** `execution_id` (UUID)
*   **FK:** `task_id` -> `scheduled_tasks`
*   **Fields:** `status` (RUNNING, SUCCESS, FAILED), `start_time` (Timestamp), `duration` (ms), `node_id` (Simulated worker host), `retry_count`.

### 3.4 Quartz Internal Tables
11 standard `QRTZ_*` tables manage clustered triggers, locks, and job details. Crucial for ensuring exactly-once execution semantics across multiple Spring Boot instances.

---

## 4. REST API Contract

Base URL: `http://localhost:8080`
Authentication: `Authorization: Bearer <JWT>` required for heavily routes.

### Security
*   **POST** `/api/auth/register` (Req: username, email, password)
*   **POST** `/api/auth/login` (Req: username, password) -> Res: JWT Token

### Task Management (`/api/tasks`)
*   **GET** `/` -> Paginated list of tasks.
*   **POST** `/` (Req: name, cron, payload, parentTaskId, tags) -> Creates task & Quartz job.
*   **PUT** `/{id}` -> Updates task metadata; reschedules in Quartz if cron differs.
*   **DELETE** `/{id}` -> Drops task; nullifies parent links in children.
*   **PATCH** `/{id}/status` -> Pauses/Resumes Quartz trigger.
*   **POST** `/{id}/trigger` -> Fires job immediately (creates ad-hoc trigger if paused).

### Telemetry
*   **GET** `/api/tasks/{id}/executions`: Paginated history for a specific task.
*   **GET** `/api/executions`: Paginated system-wide execution log.
*   **GET** `/api/dashboard/stats`: Returns aggregated KPIs (Total Tasks, Success/Fail past 24h, Active Nodes past 1h, Success Rate).

### WebSockets (`/ws`)
*   **Subscription:** `/topic/executions`
*   **Payload:** `{ "executionId", "taskName", "status", "duration", "nodeId", "timestamp" }`

---

## 5. Security & Authentication Model

The application employs stateless JWT authentication to suit the decoupled frontend.

1.  **Identity Verification:** The `AuthController` leverages `AuthenticationManager` and `UserDetailsServiceImpl` to verify BCrypt passwords against the `users` table.
2.  **Token Issuance:** `JwtUtils` generates an HS256 signed token valid for 24 hours. The secret is securely loaded via `application.yml`.
3.  **Request Filtering:** The `AuthTokenFilter` intercepts incoming HTTP calls. It extracts the JWT from the `Authorization: Bearer` header, validates the signature and expiration, and extracts the username to populate the `SecurityContextHolder`.
4.  **WebSocket Handshake:** As browsers do not support custom headers in native WebSockets, the token is passed as a URL parameter: `ws://localhost:8080/ws?token=<JWT>`. The filter gracefully falls back to checking `request.getParameter("token")` if the header is absent.

---

## 6. Frontend Execution Model

The React UI focuses on high performance and instant visual feedback.

### State Management
*   **TanStack Query (Server State):** Responsible for fetching, caching, and background-refreshing the dashboard stats, task lists, and execution histories. It removes the need for complex Redux action/reducer setups for simple API syncs.
*   **Zustand (Client State):** A minimalist store managing UI concerns: `isDark` (theme), API/WS Base URLs, `searchQuery`, and the `liveUpdates` array generated by the WebSocket. Changes are persisted to `localStorage`.

### User Interface Architecture
1.  **Dashboard View:** Houses 7 numeric KPI cards reflecting current database aggregates. An Activity Bar/Area chart visualizes execution trends, while a `<LiveFeed />` component prints WebSocket events in real-time.
2.  **Grid Views:** Searchable, tag-filterable tables for both Tasks and System-wide Executions.
3.  **Task Detail View (The DAG):** A focused view rendering a given task's configuration, its specific execution history, and a custom `DependencyGraph.tsx`. This component visually links the current task to its ancestors and downstream children using SVG arrows, mapping the execution cascade.

---

## 7. Key Algorithms & Implementation Details

### Circular Dependency Prevention
A directed acyclic graph (DAG) must not contain cycles (e.g., Task A triggers B, B triggers A).
**Algorithm:** On `TaskService.createTask` or `updateTask`, the system extracts the requested `parentTaskId`. It queries the DB for that parent, looks up *its* parent, and iterates up the chain. If the `currentTaskId` is ever encountered while walking up the lineage, an `IllegalArgumentException` is thrown, halting the database commit.

### Execution with Retries
Instead of outright failing on transient network blips, the `TaskExecutionJob` runs a `while(attempt <= 3)` loop. If the `simulateWork()` throws an exception, the thread sleeps for 2 seconds, increments the attempt counter, and updates the `TaskExecution` row in the DB.

### Cascading Execution
Upon successful execution in `TaskExecutionJob`:
1.  The job queries `taskRepository.findByParentTaskId(currentTaskId)`.
2.  For every child task found, it issues a manual `scheduler.triggerJob(childJobKey)`.
3.  This creates a cascading wave of execution where successful parent jobs immediately initiate their configured dependents.

---

## 8. Deployment Synopsis

To deploy the full orchestrator locally without external dependencies:

```bash
# 1. Boot the PostgreSQL container housing the DB and Quartz schemas
cd backend
docker-compose up -d postgres

# 2. Compile and run the Spring Boot API (Runs on :8080)
mvn spring-boot:run

# 3. In a new terminal, boot the Vite Development Server (Runs on :5174)
cd frontend
npm install
npm run dev
```

*Final configuration overrides (e.g., pointing the UI to a cloud-hosted API) can be handled dynamically via the Frontend Settings Page.*
