# 04 — Backend Design

## Overview

The backend is a **Spring Boot 3** application following a classic layered architecture:

```
Controller Layer  →  Service Layer  →  Repository Layer  →  Database
                          ↕
                     Quartz Scheduler
                          ↕
                     Job Execution Layer
```

---

## 1. Controllers

### `AuthController` — `/api/auth`

Handles user registration and login. These endpoints are **public** (no JWT required).

| Endpoint | Method | Request Body | Response |
|----------|--------|-------------|----------|
| `/api/auth/register` | `POST` | `SignupRequest` | `{ message }` |
| `/api/auth/login` | `POST` | `LoginRequest` | `JwtResponse` |

**Key logic:**
- Registration: checks for duplicate `username`/`email`, BCrypt-hashes the password, saves `User` with `ROLE_ADMIN`
- Login: delegates to `AuthenticationManager`, generates JWT via `JwtUtils`, returns token + user info

---

### `TaskController` — `/api/tasks`

Full CRUD for `ScheduledTask` entities plus scheduling operations. **All endpoints require JWT.**

| Endpoint | Method | Description |
|----------|--------|-------------|
| `GET /api/tasks` | GET | Paginated list of all tasks |
| `GET /api/tasks/list` | GET | Full unpaginated list (used by frontend dropdowns) |
| `GET /api/tasks/{id}` | GET | Single task by UUID |
| `POST /api/tasks` | POST | Create + schedule a new task |
| `PUT /api/tasks/{id}` | PUT | Update task (reschedules if cron changed) |
| `DELETE /api/tasks/{id}` | DELETE | Remove task + unschedule from Quartz |
| `PATCH /api/tasks/{id}/status` | PATCH | Toggle ACTIVE ↔ PAUSED |
| `POST /api/tasks/{id}/trigger` | POST | Manually fire task immediately |
| `GET /api/tasks/{id}/executions` | GET | Paginated execution history for one task |
| `GET /api/tasks/{id}/children` | GET | List of child tasks (dependents) |

---

### `DashboardController` — `/api/dashboard`

Aggregates real-time system statistics.

| Endpoint | Method | Description |
|----------|--------|-------------|
| `GET /api/dashboard/stats` | GET | Returns `DashboardStats` object |

**`DashboardStats` fields:**
- `totalTasks` — `count()` of all tasks
- `successful` — executions with status SUCCESS in last 24h
- `failed` — executions with status FAILED in last 24h
- `runningNow` — executions currently in RUNNING state
- `successRate` — `(totalSuccess / totalSuccess+totalFailed) × 100`
- `activeNodes` — `COUNT(DISTINCT nodeId)` in last 1 hour
- `uptimeHours` — fixed `24` (baseline placeholder)
- `executionsByDay` — empty list (placeholder for chart data)

---

### `ExecutionController` — `/api/executions`

System-wide execution history.

| Endpoint | Method | Description |
|----------|--------|-------------|
| `GET /api/executions` | GET | Paginated list of ALL executions across all tasks |

---

## 2. Service Layer

### `TaskService`

The core business logic class. Manages the dual state: **database** (JPA) and **scheduler** (Quartz).

#### `createTask(CreateTaskRequest)`
1. Validates cron expression using `CronExpression.isValidExpression()`
2. Checks for circular dependency by walking the parent chain upward
3. Saves `ScheduledTask` to DB with status `ACTIVE`
4. Calls `scheduleJob()` to register a durable `JobDetail` + `CronTrigger` with Quartz
5. Calls `updateNextRunTime()` to read the trigger's next fire time back from Quartz

#### `updateTask(UUID, CreateTaskRequest)`
1. Loads existing task, validates new cron
2. Updates fields on the entity
3. If cron changed: unschedules old job, schedules new one
4. Validates parent change for circularity

#### `deleteTask(UUID)`
1. Finds all child tasks and sets their `parentTaskId = null` (orphan-safe)
2. Unschedules and removes the Quartz job
3. Deletes the DB record

#### `toggleTaskStatus(UUID)`
- If `ACTIVE` → set `PAUSED`, call `scheduler.pauseJob()`
- If `PAUSED` → set `ACTIVE`, call `scheduler.resumeJob()`

#### `triggerTask(UUID)`
- If job exists in Quartz: calls `scheduler.triggerJob()` (fires existing scheduled job immediately)
- If not in Quartz (e.g. paused): creates a temporary `storeDurably(true)` job + one-shot trigger

#### `triggerChildTasks(UUID parentTaskId)`
- Finds all tasks with `parentTaskId = parentTaskId`
- Calls `triggerTask()` for each child (called by Quartz job on SUCCESS)

#### `validateCircularDependency(UUID currentId, UUID parentId)`
- Walks the parent chain upward
- Throws `IllegalArgumentException` if `currentId` is found anywhere in the chain

---

### `WebSocketNotificationService`

Simple wrapper around Spring's `SimpMessagingTemplate`.

```java
public void broadcastExecutionUpdate(TaskExecution execution) {
    simpMessagingTemplate.convertAndSend("/topic/executions", payload);
}
```

Broadcasts execution events to all subscribed frontend clients in real time.

---

## 3. Job Layer — `TaskExecutionJob`

The Quartz `QuartzJobBean` that actually "runs" each task. Its `executeInternal()` method:

### Execution Loop (with Retry)
```
maxRetries = 3, attempt = 0, success = false

WHILE attempt <= 3 AND NOT success:
    1. Create TaskExecution record (status=RUNNING), save to DB
    2. Broadcast RUNNING via WebSocket
    3. simulateWork(payload):
       ├── Random sleep 500–3000ms (simulates real work)
       └── If payload contains "fail":true → throw RuntimeException

    ON SUCCESS:
        ├── Set status=SUCCESS, save duration
        ├── Trigger all child tasks (dependency chain)
        └── success = true

    ON FAILURE:
        ├── Set status=FAILED, save duration
        ├── attempt++
        └── Sleep 2000ms before retry

    4. Update task.lastExecutionAt
    5. Broadcast final status via WebSocket
```

### Node ID
```java
private String getNodeId() {
    String host = System.getenv("HOSTNAME");
    return host != null ? host : "worker-node-" + ThreadLocalRandom.nextInt(1, 10);
}
```
In a real Kubernetes cluster, `HOSTNAME` would be the pod name. In local dev, a random number simulates multiple workers.

---

## 4. Configuration

### `WebSocketConfig`
```java
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig {
    // STOMP endpoint at /ws (with SockJS fallback)
    registry.addEndpoint("/ws").setAllowedOriginPatterns("*").withSockJS();
    // Message broker on topic /topic and app prefix /app
    registry.enableSimpleBroker("/topic");
    registry.setApplicationDestinationPrefixes("/app");
}
```

### `CorsConfig`
Allows all origins, headers, and methods for development. In production this should be restricted to the frontend's origin.

### `DummyDataInitializer`
`CommandLineRunner` that seeds 2 sample tasks (`Daily Data Sync`, `Weekly Report Generation`) on every startup, only if no tasks exist yet.

---

## 5. Exception Handling

`GlobalExceptionHandler` (`@RestControllerAdvice`) translates exceptions to standardized JSON:

```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Invalid Cron expression: 0 foo * * *",
  "timestamp": "2026-04-02T15:21:00Z"
}
```

Handled exceptions:
- `IllegalArgumentException` → 400
- `SchedulerException` → 500
- `MethodArgumentNotValidException` (Bean Validation) → 400
- All others → 500
