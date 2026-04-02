# 🔌 API Documentation - Distributed Task Orchestrator

The Backend provides a RESTful API for managing scheduled tasks, monitoring executions, and user authentication.

## Base URL
`http://localhost:8080/api`

---

## 🔐 Authentication API

### 1. Register User
- **URL**: `/auth/register`
- **Method**: `POST`
- **Body**:
  ```json
  {
    "username": "tester",
    "email": "tester@example.com",
    "password": "Password123!"
  }
  ```

### 2. Login
- **URL**: `/auth/login`
- **Method**: `POST`
- **Body**:
  ```json
  {
    "username": "tester",
    "password": "Password123!"
  }
  ```
- **Returns**: `{ "token": "JWT_TOKEN", "username": "tester", ... }`

---

## 📅 Tasks API

### 1. Get All Tasks (Paginated)
- **URL**: `/tasks`
- **Method**: `GET`
- **Query Params**: `page`, `size`, `sort`

### 2. Create Task
- **URL**: `/tasks`
- **Method**: `POST`
- **Headers**: `Authorization: Bearer <token>`
- **Body**:
  ```json
  {
    "taskName": "Data Sync",
    "cronExpression": "0 0 * * * ?",
    "description": "Daily sync",
    "payload": "{\"limit\": 100}",
    "parentTaskId": null,
    "tags": "production, sync"
  }
  ```

### 3. Get Task List (Unpaginated)
- **URL**: `/tasks/list`
- **Method**: `GET`
- **Description**: Returns a simple list of all tasks. Used for dependency selection in the UI.

### 4. Get Child Tasks
- **URL**: `/tasks/{id}/children`
- **Method**: `GET`
- **Description**: Returns all tasks that depend on the specified parent task.

### 5. Trigger Task Now
- **URL**: `/tasks/{id}/trigger`
- **Method**: `POST`
- **Description**: Immediately executes the task and triggers any downstream dependent tasks upon success.

---

## 📊 Monitoring & Dashboard API

### 1. Dashboard Statistics
- **URL**: `/dashboard/stats`
- **Method**: `GET`
- **Response Example**:
  ```json
  {
    "totalTasks": 12,
    "successful": 85,
    "failed": 2,
    "runningNow": 1,
    "successRate": 97.7,
    "activeNodes": 3,
    "uptimeHours": 24,
    "executionsByDay": [...]
  }
  ```

### 2. Live Execution History
- **URL**: `/executions`
- **Method**: `GET`
- **Description**: Paginated list of all system-wide task executions.

### 3. Task-Specific Executions
- **URL**: `/tasks/{id}/executions`
- **Method**: `GET`

---

## 💓 System Health
- **URL**: `/actuator/health`
- **Method**: `GET`
- **Description**: Monitoring endpoint for service availability.
