# 03 — Database Schema

## Overview

Three application tables are managed by **Spring Data JPA / Hibernate** (`ddl-auto: create`). Additionally, Quartz Scheduler auto-creates **11 internal tables** (`QRTZ_*`) in the same PostgreSQL database for job persistence.

---

## Application Tables

### 1. `users`

Stores registered operator accounts.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | `UUID` | PK, NOT NULL | Auto-generated UUID primary key |
| `username` | `VARCHAR(255)` | NOT NULL, UNIQUE | Login username |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | User email address |
| `password` | `VARCHAR(255)` | NOT NULL | BCrypt-hashed password |
| `role` | `VARCHAR(50)` | NOT NULL | `ROLE_ADMIN` or `ROLE_USER` |

**Java Entity:** `User.java`

```java
@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    @Column(nullable = false, unique = true) private String username;
    @Column(nullable = false, unique = true) private String email;
    @Column(nullable = false) private String password;
    @Enumerated(EnumType.STRING) private Role role;
}
```

---

### 2. `scheduled_tasks`

The core entity. Represents every task registered in the orchestrator.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `task_id` | `UUID` | PK, NOT NULL | Auto-generated UUID |
| `task_name` | `VARCHAR(255)` | NOT NULL | Human-readable task name |
| `cron_expression` | `VARCHAR(255)` | NOT NULL | 6-field Quartz cron (e.g. `0 * * * * ?`) |
| `description` | `VARCHAR(500)` | nullable | Optional task description |
| `status` | `VARCHAR(50)` | NOT NULL | `ACTIVE` or `PAUSED` |
| `payload` | `TEXT` | nullable | JSON string passed to the executor |
| `parent_task_id` | `UUID` | nullable, FK (self) | If set, this task runs after parent succeeds |
| `last_execution_at` | `TIMESTAMP` | nullable | Timestamp of most recent execution start |
| `next_run_at` | `TIMESTAMP` | nullable | Next scheduled fire time from Quartz |
| `tags` | `VARCHAR(500)` | nullable | Comma-separated tag labels (e.g. `"v1, core"`) |

**Self-referencing relationship:** `parent_task_id` references `task_id` in the same table, forming the dependency DAG.

**Java Entity:** `ScheduledTask.java`

```java
@Entity
@Table(name = "scheduled_tasks")
public class ScheduledTask {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(nullable = false)          private String taskName;
    @Column(nullable = false)          private String cronExpression;
    @Column(length = 500)              private String description;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)          private TaskStatus status;
    @Column(columnDefinition = "TEXT") private String payload;
    @Column(name = "parent_task_id")   private UUID parentTaskId;
    private Instant lastExecutionAt;
    private Instant nextRunAt;
    @Column(length = 500)              private String tags;
}
```

---

### 3. `task_executions`

Audit log of every individual execution attempt.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `execution_id` | `UUID` | PK, NOT NULL | Auto-generated UUID |
| `task_id` | `UUID` | FK → `scheduled_tasks.task_id`, NOT NULL | The task that was executed |
| `status` | `VARCHAR(50)` | NOT NULL | `RUNNING`, `SUCCESS`, or `FAILED` |
| `start_time` | `TIMESTAMP` | NOT NULL | When execution began |
| `duration` | `BIGINT` | nullable | Duration in milliseconds |
| `node_id` | `VARCHAR(255)` | NOT NULL | Worker node identifier (`worker-node-N` or `$HOSTNAME`) |
| `retry_count` | `INTEGER` | NOT NULL, default 0 | Attempt number (0 = first try, max 3) |

**Java Entity:** `TaskExecution.java`

```java
@Entity
@Table(name = "task_executions")
public class TaskExecution {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID executionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", referencedColumnName = "task_id", nullable = false)
    private ScheduledTask scheduledTask;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)                                    private ExecutionStatus status;
    @Column(nullable = false)                                    private Instant startTime;
    private Long duration;
    @Column(nullable = false)                                    private String nodeId;
    @Column(nullable = false, columnDefinition = "integer default 0")
    private Integer retryCount = 0;
}
```

---

## Enumerations

### `TaskStatus`
```java
public enum TaskStatus { ACTIVE, PAUSED }
```

### `ExecutionStatus`
```java
public enum ExecutionStatus { RUNNING, SUCCESS, FAILED }
```

### `Role`
```java
public enum Role { ROLE_ADMIN, ROLE_USER }
```

---

## Entity Relationships

```
users (1) ────────────── (no direct FK in DB; auth layer only)

scheduled_tasks
       │
       │ self-join (parent_task_id → task_id)
       │ [forms the dependency DAG]
       │
task_executions (many) ──── task_id ──── (1) scheduled_tasks
```

---

## Quartz Tables (Auto-Created)

Quartz creates these tables on startup (`initialize-schema: always`):

| Table | Purpose |
|-------|---------|
| `QRTZ_JOB_DETAILS` | Stores every registered JobDetail |
| `QRTZ_TRIGGERS` | Base trigger data |
| `QRTZ_CRON_TRIGGERS` | Cron-specific trigger data |
| `QRTZ_SIMPLE_TRIGGERS` | Simple (one-shot) trigger data |
| `QRTZ_SIMPROP_TRIGGERS` | Calendar interval triggers |
| `QRTZ_BLOB_TRIGGERS` | Custom blob triggers |
| `QRTZ_CALENDARS` | Named calendars |
| `QRTZ_PAUSED_TRIGGER_GRPS` | Paused trigger groups |
| `QRTZ_FIRED_TRIGGERS` | Tracks currently firing triggers |
| `QRTZ_SCHEDULER_STATE` | Cluster node heartbeats |
| `QRTZ_LOCKS` | Pessimistic locks for cluster coordination |

All Quartz jobs are stored in the **`orchestrator`** group. Manual (one-shot) triggers use the **`manual`** group.

---

## Repository Queries

### `ScheduledTaskRepository`
```java
List<ScheduledTask> findByParentTaskId(UUID parentTaskId);
```

### `TaskExecutionRepository`
```java
// Count executions by status in a time window
long countByStatusAndStartTimeAfter(ExecutionStatus status, Instant after);

// Count total executions by status (all time)
long countByStatus(ExecutionStatus status);

// Count distinct worker nodes active in a time window
@Query("SELECT COUNT(DISTINCT e.nodeId) FROM TaskExecution e WHERE e.startTime > :after")
long countActiveNodesAfter(Instant after);

// Paginated execution history for a single task
Page<TaskExecution> findByScheduledTaskTaskIdOrderByStartTimeDesc(UUID taskId, Pageable pageable);
```
