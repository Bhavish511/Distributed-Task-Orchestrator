# 05 — API Reference

## Base URL
```
http://localhost:8080
```

## Authentication

All endpoints except `/api/auth/*` and `/actuator/*` require a valid JWT in the `Authorization` header:
```
Authorization: Bearer <your-jwt-token>
```

---

## Auth Endpoints

### POST `/api/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "Password123!"
}
```

**Response 200:**
```json
{ "message": "User registered successfully!" }
```

**Response 400 (duplicate username):**
```json
{ "message": "Error: Username is already taken!" }
```

---

### POST `/api/auth/login`
Authenticate and receive a JWT token.

**Request Body:**
```json
{
  "username": "testuser",
  "password": "Password123!"
}
```

**Response 200:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "id": "a1b2c3d4-...",
  "username": "testuser",
  "email": "test@example.com",
  "role": "ROLE_ADMIN"
}
```

**Response 401:** `Bad credentials`

---

## Task Endpoints

### GET `/api/tasks`
Get a paginated list of all scheduled tasks.

**Query params:** `page` (default 0), `size` (default 20), `sort`

**Response 200:**
```json
{
  "content": [
    {
      "taskId": "550e8400-e29b-41d4-a716-446655440000",
      "taskName": "Daily Data Sync",
      "cronExpression": "0 0 2 * * ?",
      "description": "Syncs data from external API",
      "status": "ACTIVE",
      "payload": "{\"url\": \"https://api.example.com/data\"}",
      "parentTaskId": null,
      "lastExecutionAt": "2026-04-02T14:00:00Z",
      "nextRunAt": "2026-04-03T02:00:00Z",
      "tags": "production, nightly"
    }
  ],
  "totalElements": 4,
  "totalPages": 1,
  "numberOfElements": 4
}
```

---

### GET `/api/tasks/list`
Get all tasks as a flat list (no pagination). Used by the frontend's parent task dropdown.

**Response 200:** `Array<ScheduledTask>`

---

### GET `/api/tasks/{id}`
Get a single task by UUID.

**Response 200:** `ScheduledTask` object  
**Response 404:** Task not found

---

### POST `/api/tasks`
Create a new scheduled task.

**Request Body:**
```json
{
  "taskName": "Cleanup Temp Files",
  "cronExpression": "0 0 3 * * ?",
  "description": "Removes files older than 7 days",
  "payload": "{\"path\": \"/tmp\", \"maxAge\": 7}",
  "parentTaskId": null,
  "tags": "cleanup, nightly"
}
```

**Cron Expression Format (6-field Quartz):**
```
Seconds Minutes Hours DayOfMonth Month DayOfWeek
0       *       *     *          *     ?
```

**Response 200:** Created `ScheduledTask` object  
**Response 400:** Invalid cron expression or circular dependency

---

### PUT `/api/tasks/{id}`
Update an existing task. Same request body as POST.

If `cronExpression` changes, the existing Quartz trigger is removed and a new one is created.

**Response 200:** Updated `ScheduledTask`  
**Response 400/404:** Validation error or not found

---

### DELETE `/api/tasks/{id}`
Delete a task. Child tasks have their `parentTaskId` set to `null` before deletion.

**Response 204:** No content

---

### PATCH `/api/tasks/{id}/status`
Toggle task status between `ACTIVE` and `PAUSED`.

- `ACTIVE → PAUSED`: Quartz pauses the trigger (job won't fire)
- `PAUSED → ACTIVE`: Quartz resumes the trigger

**Response 200:** Updated `ScheduledTask`

---

### POST `/api/tasks/{id}/trigger`
Manually trigger immediate execution of a task, regardless of its schedule or status.

**Response 200:** Empty body

> If the Quartz job exists, it fires it directly. If the task is paused (no active trigger), a temporary one-shot job is created, run, and discarded.

---

### GET `/api/tasks/{id}/executions`
Get paginated execution history for a specific task, ordered newest first.

**Query params:** `page`, `size`

**Response 200:**
```json
{
  "content": [
    {
      "executionId": "abc123...",
      "status": "SUCCESS",
      "startTime": "2026-04-02T20:41:00Z",
      "duration": 1247,
      "nodeId": "worker-node-3",
      "retryCount": 0
    }
  ],
  "totalElements": 21,
  "totalPages": 3
}
```

---

### GET `/api/tasks/{id}/children`
Get all tasks that have `parentTaskId = {id}` (direct dependents).

**Response 200:** `Array<ScheduledTask>`

---

## Execution Endpoints

### GET `/api/executions`
System-wide paginated execution history across all tasks.

**Query params:** `page`, `size`

**Response 200:** Same shape as `/api/tasks/{id}/executions`

---

## Dashboard Endpoints

### GET `/api/dashboard/stats`
Returns real-time system KPI statistics.

**Response 200:**
```json
{
  "totalTasks": 4,
  "successful": 21,
  "failed": 0,
  "runningNow": 0,
  "successRate": 100.0,
  "activeNodes": 8,
  "uptimeHours": 24,
  "executionsByDay": []
}
```

| Field | Source |
|-------|--------|
| `totalTasks` | `COUNT(*)` from `scheduled_tasks` |
| `successful` | `COUNT(*)` where `status=SUCCESS` AND `startTime > now()-24h` |
| `failed` | `COUNT(*)` where `status=FAILED` AND `startTime > now()-24h` |
| `runningNow` | `COUNT(*)` where `status=RUNNING` |
| `successRate` | `totalSuccess / (totalSuccess + totalFailed) * 100` |
| `activeNodes` | `COUNT(DISTINCT nodeId)` where `startTime > now()-1h` |

---

## Health Endpoint

### GET `/actuator/health`
Spring Boot Actuator health check. Used by the frontend's "Connected/Offline" indicator.

**Response 200:**
```json
{
  "status": "UP",
  "components": {
    "db": { "status": "UP" },
    "diskSpace": { "status": "UP" }
  }
}
```

---

## WebSocket

**Protocol:** STOMP over SockJS  
**Endpoint:** `ws://localhost:8080/ws`  
**Topic:** `/topic/executions`

**Incoming Message Shape:**
```json
{
  "executionId": "abc123-...",
  "taskName": "Daily Data Sync",
  "status": "SUCCESS",
  "duration": 1247,
  "nodeId": "worker-node-3",
  "timestamp": "2026-04-02T20:41:00Z"
}
```

**Message is broadcast:** On RUNNING start AND on final status (SUCCESS or FAILED).

---

## Error Response Format

All error responses follow this structure:
```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Invalid Cron expression: 0 foo * * *",
  "timestamp": "2026-04-02T15:21:00Z"
}
```
