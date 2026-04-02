# 08 — Features Guide

A complete guide to every user-facing feature of the Distributed Task Orchestrator.

---

## 1. Authentication

### Register
1. Open http://localhost:5174
2. Click **"Register here"** on the login page
3. Enter: **Username**, **Email**, **Password** (min 6 chars)
4. Click **Register** — you are automatically logged in

### Login
1. Enter **Username** and **Password**
2. Click **Log In**
3. JWT token is stored in localStorage — you stay logged in across page refreshes

### Logout
- Click **Logout** in the top-right corner
- Token is cleared, redirected to `/login`

---

## 2. Dashboard — System Overview

The dashboard is the landing page after login. It shows a real-time 360° view of the system.

### KPI Cards (7 total)
| Card | Icon | Description |
|------|------|-------------|
| **Total Tasks** | 🕐 | Count of all registered tasks |
| **Successful** | ✅ | Successful executions in last 24h |
| **Failed** | ❌ | Failed executions in last 24h |
| **Running Now** | ▶️ | Tasks currently executing |
| **Success Rate** | 📊 | `(success / total) × 100` — all time |
| **Active Nodes** | 🔲 | Distinct worker nodes active in last 1h |
| **System Uptime** | 📈 | Instance age baseline (24h) |

### Activity Chart
- Area chart or Bar chart (toggle with **Area/Bar** buttons)
- Shows execution volume over last 7 days or 30 days
- Hover for custom dark-mode tooltip

### Live Feed
- Real-time execution events streamed over WebSocket
- Color-coded: 🟢 SUCCESS, 🔴 FAILED, 🔵 RUNNING
- Timestamps in relative format ("2 minutes ago")
- Max 50 events shown (FIFO)
- Click **View All →** to go to full History page

---

## 3. Task Management

Navigate to **Tasks** in the sidebar.

### Create a New Task
1. Click **+ New Task** (top-right or sidebar shortcut)
2. Fill in the form:

| Field | Required | Notes |
|-------|----------|-------|
| **Task Name** | ✅ | Min 3 characters |
| **Cron Expression** | ✅ | 6-field Quartz cron (or use Presets) |
| **Parent Task** | ❌ | If set, this task runs after parent succeeds |
| **Tags** | ❌ | Comma-separated labels (e.g. `v1, production`) |
| **Description** | ❌ | Free-text description |
| **JSON Payload** | ❌ | Valid JSON passed to executor |

3. Click **Create Task** — the task appears in the table and is immediately scheduled

### Cron Expression Presets
Click the **Presets** button next to the cron field to pick from:
| Label | Expression | Meaning |
|-------|-----------|---------|
| Every minute | `0 * * * * ?` | Fires every 60 seconds |
| Every hour | `0 0 * * * ?` | Fires at top of every hour |
| Every day | `0 0 0 * * ?` | Fires at midnight daily |
| Every Monday | `0 0 9 ? * MON` | Fires Monday at 9:00 AM |
| Every month | `0 0 1 1 * ?` | Fires 1st of every month at 1:00 AM |

A **human-readable preview** appears below the input (e.g. "⚡ Runs every 60 seconds").

### Edit a Task
- Click the **✏️ edit** (pencil) icon on any task row
- The form pre-fills with the task's current values
- Changing the cron expression re-schedules the task automatically
- Click **Update Task**

### Delete a Task
- Click the **🗑️** (trash) icon
- Confirm in the dialog
- The task and its Quartz job are permanently removed
- Any child tasks have their parent link cleared (they become standalone)

### Pause / Resume
- Click **⏸** to pause — the task stops firing on its schedule
- Click **▶️** to resume — scheduling resumes from the current time
- Status badge in the table changes to `ACTIVE` or `PAUSED`

### Run Now (Manual Trigger)
- Click **⚡** in the Actions column
- The task executes immediately, regardless of its schedule or pause state
- A toast notification confirms: "Task triggered successfully!"
- The Live Feed updates within seconds

---

## 4. Task Filtering & Search

### Text Search
- Type in the **search bar** in the top navigation
- Filters tasks by **task name** AND **tags** simultaneously
- Search is live (no submit button needed)
- Searching `"v1"` will show all tasks tagged with `v1`

### Status Filter
Tabs above the task table:
- **ALL** — shows every task
- **ACTIVE** — only running/scheduled tasks
- **PAUSED** — only paused tasks
- **RUNNING** — only tasks currently executing

### Tag Badges
Each task in the table shows its tags as small badge pills below the task name. Tags are a quick visual categorization at a glance.

---

## 5. Task Detail Page

Click any **task name** in the table to open its dedicated detail page.

### Info Cards (4)
| Card | Data |
|------|------|
| Cron Schedule | The 6-field cron expression |
| Next Run | Formatted next scheduled fire time |
| Last Success | Timestamp of last successful execution |
| Task ID | Full UUID (useful for API calls) |

### Task Dependency Graph
Shows the task's position in the DAG:
- If the task has **no parent**: shows "ROOT TASK (NO ANCESTORS)" label
- The **CURRENT NODE** box highlights the task being viewed
- A **green arrow** points downward to each direct child/dependent task
- Click any child node to navigate to its detail page

### Execution History
- Paginated table of all past executions for this specific task
- Columns: Execution ID, Status, Start Time, Duration (ms), Worker Node, Retry Count
- Ordered newest first

### JSON Payload
- Displays the task's current payload in a dark code block
- Auto-formatted from raw JSON string

---

## 6. Task Dependencies (Chain Execution)

### Setting Up a Chain
1. Create **Parent Task A** (standalone)
2. Create **Child Task B**, selecting **Task A** in the "Parent Task" dropdown
3. When Task A **succeeds**, Task B is **automatically triggered**
4. If Task A **fails** (after all retries), Task B is **NOT triggered**

### Circular Dependency Prevention
The system prevents you from creating dependency loops:
- A task cannot be its own parent
- Setting a parent that would create a cycle (A→B→A) throws a 400 error
- The validation walks the full ancestor chain on every create/update

---

## 7. Execution History (System-Wide)

Navigate to **History** in the sidebar.

- Shows ALL executions across ALL tasks
- Text search filters by task name or worker node ID
- Status filter chips: ALL / SUCCESS / FAILED / RUNNING
- Paginated — Previous/Next buttons with "Showing X of Y" count

**Table Columns:**
| Column | Description |
|--------|-------------|
| Execution ID | First 8 characters of UUID |
| Task Name | Name of the triggering task |
| Status | Icon + badge |
| Start Time | Formatted date and time |
| Duration | Milliseconds the execution took |
| Worker Node | Node identifier (e.g. `worker-node-3`) |

---

## 8. Settings

Navigate to **Settings** in the sidebar.

### API Connection
- **API Base URL**: Default `http://localhost:8080` — change if backend is hosted elsewhere
- **WebSocket URL**: Default `http://localhost:8080/ws`
- Changes take effect on the next API request (no page reload)

### Polling Interval
Controls how often the Dashboard KPI cards auto-refresh:
- 10 seconds / 30 seconds / 1 minute / 5 minutes

### Appearance
- Toggle **Light ☀️ / Dark 🌙** mode
- Preference is synced with the TopBar button
- Persists to localStorage

---

## 9. API Health Indicator

The **🟢 Connected / 🔴 Offline** badge in the top navigation bar:
- Polls `GET /actuator/health` every **15 seconds**
- Green = backend is reachable and database is UP
- Red = backend is unreachable or unhealthy
- Errors are silently suppressed (no toast shown)

---

## 10. Retry Logic

Every task execution automatically retries up to **3 times** on failure:
- **Attempt 0**: Initial execution
- **On failure**: Wait 2 seconds, try again
- **Attempts 1, 2, 3**: Same work simulation
- After 3 failed attempts: final status = `FAILED`, no more retries
- Each attempt is recorded as a separate `TaskExecution` row with `retryCount`

To intentionally trigger a failure for testing:
```json
{ "fail": true }
```
Set this as the task's JSON Payload — `simulateWork()` will throw an exception.
