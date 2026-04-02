# 01 — Project Approach

## 1. Problem Statement

Modern distributed systems run dozens to hundreds of background jobs — data sync pipelines, report generation, cache warm-ups, cleanup routines — spread across multiple nodes. Managing these jobs manually is:

- **Error-prone**: No single view of what is running or has failed
- **Opaque**: No visibility into which jobs depend on which others
- **Fragile**: No retry logic, no audit trail, no real-time alerts
- **Unorganized**: No tagging, searching, or categorization of jobs

The **Distributed Task Orchestrator** solves this by providing a centralized control plane — a web dashboard backed by a robust scheduling engine — where operators can define, monitor, trigger, and visualize all tasks and their dependencies from a single interface.

---

## 2. Project Goals

### Primary Goals
1. **Task Scheduling** — Allow creation of tasks with Quartz-compatible 6-field cron expressions
2. **Full Lifecycle Management** — Create, read, update, delete, pause, resume, and manually trigger tasks
3. **Execution History** — Record each run with status, duration, worker node, and retry count
4. **Real-time Monitoring** — Push live execution events to the UI over WebSocket
5. **Authentication** — Gate all APIs behind JWT-based authentication

### Advanced Goals (Phase 2)
6. **Dependency Chaining (DAG)** — Link tasks in a parent-child hierarchy; child triggers on parent success
7. **Visual DAG Rendering** — Show dependency graphs interactively on the Task Detail page
8. **Task Tagging** — Attach searchable labels to tasks for quick categorization
9. **Cluster Monitoring** — Count distinct active worker nodes in the last hour
10. **Failure Propagation Safety** — Dependent tasks must NOT run if parent fails

---

## 3. Design Philosophy

### 3.1 Separation of Concerns
The frontend and backend are **fully decoupled**:
- The backend exposes a well-defined **REST API + WebSocket** interface
- The frontend is a static SPA that speaks only HTTP and STOMP
- Either side can be deployed, scaled, or replaced independently

### 3.2 Reliability Over Convenience
- **Quartz Scheduler** (not Spring's `@Scheduled`) is used so jobs persist in the database and survive restarts
- **Transactions** wrap every state change — if a job fails to schedule, the DB record is rolled back
- **Retry Logic** — Each job attempts up to 3 times with 2-second back-off before marking FAILED

### 3.3 Observability First
- Every execution is recorded as a `TaskExecution` row — full audit trail
- WebSocket broadcasts every state transition (RUNNING → SUCCESS/FAILED)
- Dashboard KPIs are computed from real DB aggregations, not cached stubs

### 3.4 Incremental Delivery
The project was built in two phases to deliver a working core quickly, then layer on advanced features without breaking anything:

| Phase | Theme | Deliverable |
|-------|-------|-------------|
| Phase 1 | Core Stability | CRUD, scheduling, history, JWT, WebSocket |
| Phase 2 | Intelligence & Visualization | DAG, tagging, dependency chaining, cluster metrics |

---

## 4. Technology Decisions

### Why Spring Boot?
- Industry-standard Java framework with first-class JPA, Security, and WebSocket support
- Auto-configuration reduces boilerplate significantly
- Excellent ecosystem: Quartz integration, Actuator health endpoints out of the box

### Why Quartz Scheduler?
- **Persistent** — jobs stored in DB, survive application restarts
- **Clustered** — multiple nodes share the same job store; no duplicate executions
- **Flexible** — supports the 6-field cron syntax (seconds precision) and one-off triggers
- **Mature** — battle-tested in enterprise Java since 2001

### Why PostgreSQL?
- Quartz's JDBC job store has a first-class PostgreSQL delegate
- UUID primary keys are natively supported
- Strong ACID guarantees essential for execution audit trail integrity

### Why React + TanStack Query?
- **TanStack Query** (formerly React Query) handles server state elegantly — caching, background refetch, pagination — without Redux boilerplate
- **Zustand** is 2KB and handles UI state (dark mode, search, settings) with persistence to `localStorage`
- **Vite** provides sub-second HMR, making development very fast

### Why Tailwind CSS?
- Utility-first approach keeps component styles co-located with markup
- Dark mode support via `class` strategy is trivial to implement
- No runtime overhead — PurgeCSS keeps the bundle tiny

### Why JWT (not sessions)?
- The frontend is a static SPA on a different origin — cookie-based sessions add complexity
- JWT allows the frontend to store the token in memory/localStorage and send it with every request
- Stateless — the backend does not need to maintain session storage

---

## 5. Constraints & Assumptions

| Constraint | Decision |
|-----------|----------|
| Single tenant | All users share the same task pool (ADMIN role by default) |
| Simulated worker | `TaskExecutionJob` simulates work with random delay (500–3000ms) |
| PostgreSQL required | Quartz JDBC store requires a relational DB |
| No Docker required for frontend | Vite dev server runs directly via `npm run dev` |
| 6-field cron only | Quartz uses `seconds minutes hours day month day-of-week` format |
