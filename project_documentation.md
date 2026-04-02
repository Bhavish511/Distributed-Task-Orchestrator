# Distributed Task Orchestrator — Complete Project Documentation

> A production-quality, real-time dashboard for scheduling, monitoring, and managing distributed tasks.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [Project Structure](#4-project-structure)
5. [Features (End-to-End)](#5-features)
6. [Pages & Components](#6-pages--components)
7. [API Contract](#7-api-contract)
8. [State Management](#8-state-management)
9. [Real-Time WebSocket](#9-real-time-websocket)
10. [Configuration & Environment](#10-configuration--environment)
11. [Running & Building](#11-running--building)

---

## 1. Project Overview

The **Distributed Task Orchestrator** frontend is a single-page application (SPA) that provides a real-time control plane for a backend task scheduling system. It lets operators:

- Schedule tasks with cron expressions
- Monitor execution history across all worker nodes
- Watch live task executions via WebSocket streaming
- Manage task lifecycle (create / update / pause / delete / trigger manually)

The frontend is deliberately decoupled from the backend — it communicates entirely through a well-defined REST API and a STOMP/WebSocket endpoint.

---

## 2. Tech Stack

| Layer | Technology | Version | Purpose |
|-------|-----------|---------|---------|
| **UI Framework** | React | 18 | Component model, hooks, rendering |
| **Build Tool** | Vite | 5 | Lightning-fast dev server + bundler |
| **Styling** | Tailwind CSS | 3 | Utility-first CSS, dark mode |
| **Routing** | React Router DOM | 6 | Client-side SPA routing |
| **Server State** | TanStack Query | 5 | Data fetching, caching, background refetch |
| **Global State** | Zustand | 4 | Lightweight global UI state with persistence |
| **HTTP Client** | Axios | 1.x | REST API requests, interceptors |
| **WebSocket** | STOMP.js + SockJS | latest | Real-time execution event streaming |
| **Forms** | React Hook Form + Zod | 7 + 3 | Form state, schema validation |
| **Charts** | Recharts | 2 | Activity area/bar charts |
| **Dates** | date-fns | 3 | Human-readable timestamps |
| **Icons** | Lucide React | latest | Consistent SVG icon set |
| **Notifications** | React Hot Toast | 2 | Success/error toast messages |
| **Fonts** | Inter (Google Fonts) | — | Modern, readable typography |

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     React SPA (Vite)                    │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Pages       │  │  Components  │  │  Hooks       │  │
│  │ Dashboard    │  │ Layout       │  │ useTasks     │  │
│  │ Tasks        │  │ Tasks        │  │ useWebSocket │  │
│  │ History      │  │ Dashboard    │  │ useRunTask   │  │
│  │ TaskDetail   │  │ Common       │  │ useApiHealth │  │
│  │ Settings     │  └──────────────┘  └──────────────┘  │
│  │ NotFound     │                                       │
│  └──────────────┘  ┌──────────────┐  ┌──────────────┐  │
│                    │  Zustand     │  │  TanStack    │  │
│                    │  Store       │  │  Query       │  │
│                    │  (UI State)  │  │  (API Cache) │  │
│                    └──────────────┘  └──────────────┘  │
└────────────────────────┬────────────────────┬───────────┘
                         │ REST (Axios)        │ STOMP/WS
                         ▼                    ▼
              ┌──────────────────┐  ┌──────────────────┐
              │  Spring Boot API │  │  WebSocket Broker│
              │  :8080           │  │  /ws (SockJS)    │
              └──────────────────┘  └──────────────────┘
```

### Key Design Decisions

- **TanStack Query** handles all server state (tasks, executions, stats, health). It provides automatic caching, background refetching, and loading/error states without boilerplate.
- **Zustand with `persist`** handles all UI state (dark mode, search query, settings). The `persist` middleware saves preferences to `localStorage` automatically.
- **Axios interceptors** provide global error handling (toast on failure) and dynamic `baseURL` reading from persisted settings.
- **Error Boundary** wraps the entire app to prevent catastrophic crashes from unhandled errors.

---

## 4. Project Structure

```
frontend/
├── index.html               # App entry, Google Fonts, global polyfill
├── .env.example             # Required environment variables
├── vite.config.js           # Build config
├── tailwind.config.js       # Theme, dark mode config
└── src/
    ├── main.jsx             # App bootstrap, providers
    ├── App.jsx              # Router, routes, Toaster
    ├── index.css            # Base styles, scrollbar, animations
    │
    ├── api/
    │   └── client.js        # Axios instance, interceptors, dynamic baseURL
    │
    ├── hooks/
    │   ├── useTasks.js      # All TanStack Query hooks
    │   └── useWebSocket.js  # STOMP/SockJS WebSocket hook
    │
    ├── store/
    │   └── taskStore.js     # Zustand global store (dark mode, search, settings)
    │
    ├── components/
    │   ├── common/          # Reusable UI primitives
    │   │   ├── Button.jsx
    │   │   ├── Badge.jsx
    │   │   ├── Modal.jsx
    │   │   ├── Spinner.jsx
    │   │   ├── Skeleton.jsx
    │   │   └── ErrorBoundary.jsx
    │   ├── layout/
    │   │   ├── AppShell.jsx
    │   │   ├── Sidebar.jsx
    │   │   └── TopBar.jsx
    │   ├── dashboard/
    │   │   ├── StatsGrid.jsx
    │   │   ├── ActivityChart.jsx
    │   │   └── LiveFeed.jsx
    │   ├── tasks/
    │   │   ├── TaskTable.jsx
    │   │   ├── TaskForm.jsx
    │   │   └── TaskStatusBadge.jsx
    │   └── executions/
    │
    └── pages/
        ├── DashboardPage.jsx
        ├── TasksPage.jsx
        ├── TaskDetailPage.jsx
        ├── HistoryPage.jsx
        ├── SettingsPage.jsx
        └── NotFoundPage.jsx
```

---

## 5. Features

### 5.1 Dashboard — System Overview

The landing page provides a real-time bird's-eye view of the entire system.

**KPI Stats Grid (5 cards)**
| Card | Description |
|------|-------------|
| Total Tasks | Count of all registered scheduled tasks |
| Successful | Total successful executions (last 24h) |
| Failed | Total failed executions (last 24h) |
| Running Now | Count of actively executing tasks |
| Success Rate | `successful / (successful + failed) × 100%` — all time |

Each card has a trend badge (↑/↓ percentage), hover lift animation, and status-coded color (green/red/amber/blue).

**Activity Chart**
- Area chart or Bar chart (toggle between modes) showing execution volume per day
- Custom dark-mode tooltip
- Range selector (Last 7 days / Last 30 days)
- Animated transitions between chart types

**Live Execution Feed**
- Real-time execution events streamed from the backend via WebSocket
- Color-coded by status: ✅ SUCCESS (green), ❌ FAILED (red), ⚡ RUNNING (blue)
- Event count badge
- Timestamps in relative format ("2 minutes ago")
- "View All" link navigates to History

**Skeleton Loading**
- All 5 KPI cards show animated skeleton placeholders while data loads
- Prevents layout shift and provides premium loading experience

---

### 5.2 Task Management — Full CRUD

A table-based interface for managing all scheduled tasks.

**Task Table Columns**
| Column | Content |
|--------|---------|
| Task Info | Name (clickable → detail), description |
| Schedule | Cron expression (monospace badge), "UTC Timezone" label |
| Status | Color-coded badge (ACTIVE / PAUSED / RUNNING / ERROR) |
| Last Run | Human-friendly date (e.g., "Mar 27, 14:30") |
| Actions | ⚡ Run Now, ▶/⏸ Toggle, ✏️ Edit, 🗑 Delete |

**Row Actions**
- **⚡ Run Now** — Immediately triggers the task (`POST /api/tasks/{id}/run`)
- **▶/⏸ Toggle** — Switches between ACTIVE and PAUSED status
- **✏️ Edit** — Opens the edit modal pre-filled with task data
- **🗑 Delete** — Prompts confirmation, then deletes the task

**Filtering**
- **Global Search** — Type in the TopBar search box to filter tasks by name (live, no submit)
- **Status Chips** — ALL / ACTIVE / PAUSED / RUNNING filter buttons above the table

**Pagination**
- Previous / Next buttons
- Shows "X tasks of Y total" count

---

### 5.3 Task Creation & Editing — Modal Form

Opens in a modal dialog when clicking "New Task" or the edit button.

**Form Fields**

| Field | Validation | Feature |
|-------|-----------|---------|
| Task Name | Min 3 chars, required | — |
| Cron Expression | Min 5 chars, required | Presets dropdown + human-readable preview |
| Description | Optional | — |
| JSON Payload | Must be valid JSON | Format JSON button auto-prettifies |

**Cron Presets**
Click "Presets" to select from 5 common schedules:
- Every minute → `0 * * * * *`
- Every hour → `0 0 * * * *`
- Every day → `0 0 0 * * *`
- Every Monday → `0 0 9 * * MON`
- Every month → `0 0 1 1 * *`

After selecting, the **human-readable preview** appears below the input (e.g., "⚡ Runs at midnight daily").

**UX Details**
- **Escape key** closes the modal
- **Click outside** the panel closes the modal
- Invalid fields show inline red error messages
- Submit button shows a spinner during save (`isLoading` state)
- ARIA `role="dialog"` + `aria-modal="true"` for accessibility

---

### 5.4 Task Detail Page

A deep-dive view for a single task, accessed by clicking its name in the table.

**Header**
- Task name + status badge
- "← Back" breadcrumb
- **⚡ Run Now** button (triggers manual execution)
- **↻ Refresh** button

**4 Detail Cards**
| Card | Data |
|------|------|
| Cron Schedule | Cron expression string |
| Next Run | Formatted timestamp of next scheduled execution |
| Last Success | Timestamp of most recent successful execution |
| Task ID | Internal task identifier |

**Execution History Table**
- Lists recent executions for this specific task
- Columns: ID, Status, Start Time, Duration, Worker Node

**JSON Payload Panel**
- Displays the task's payload in a dark code block (`pre` with syntax highlighting)
- Auto-formats malformed JSON gracefully

---

### 5.5 Execution History — System-Wide Log

A paginated, searchable table of all executions across the entire system.

**Filters**
- **Text search** — filters by task name or node ID
- **Status chips** — ALL / SUCCESS / FAILED / RUNNING

**Table Columns**
| Column | Description |
|--------|-------------|
| Execution ID | Short hex ID (first 8 chars) |
| Task Name | Name of the triggering task |
| Status | Icon + badge (✅/❌/⚡) |
| Start Time | Formatted date + time |
| Duration | Milliseconds |
| Worker Node | Monospace node identifier |

**Pagination** — Previous / Next buttons with total count display.

---

### 5.6 Settings Page

User-configurable preferences stored in `localStorage`.

**API Connection**
- **API Base URL** — The REST API root (default: `http://localhost:8080`)
- **WebSocket URL** — The STOMP endpoint (default: `http://localhost:8080/ws`)
- Changes take effect immediately on the next API call (no page reload needed)

**Polling Interval**
- Choose how often dashboard stats auto-refresh: 10s / 30s / 1min / 5min

**Appearance**
- ☀️ Light / 🌙 Dark theme toggle
- Same as the TopBar button — synced via Zustand

**About**
- Application name, version, framework, state library

---

### 5.7 Dark Mode

Full dark mode support across the entire application.

- Toggle via TopBar **sun/moon icon** or Settings page
- Stored in Zustand and **persisted to localStorage** (survives page reload)
- Applied by toggling the `dark` class on `<html>` (Tailwind `darkMode: 'class'`)
- Smooth 150ms CSS transitions on background, border, and text colors

---

### 5.8 API Health Indicator

A live connectivity badge in the TopBar.

- Polls `GET /actuator/health` every **15 seconds**
- Shows **🟢 Connected** (green) or **🔴 Offline** (red/pink)
- Health check errors are silently suppressed — they do not trigger global error toasts
- Helps operators know instantly if the backend is reachable

---

### 5.9 Real-Time Execution Feed (WebSocket)

Live events from the backend appear in the Dashboard's Live Feed without page refresh.

- Connection established using **STOMP over SockJS** (`@stomp/stompjs` + `sockjs-client`)
- Subscribes to topic: `/topic/executions`
- Incoming JSON messages are parsed and prepended to the live feed list (max 50 entries, FIFO)
- Connection is established once on Dashboard mount, cleaned up on unmount

---

### 5.10 Error Handling

**Global Error Boundary** — wraps the entire `<App>` so that unexpected runtime errors display a user-friendly fallback screen instead of a blank page.

**API Error Toasts** — Axios response interceptor catches all non-2xx responses and shows a toast notification with the server's error message.

**Toast Deduplication** — Uses a stable ID per message to prevent the same error showing multiple times simultaneously.

**Skeleton Loaders** — All data-fetching states show skeleton placeholders rather than raw spinners, preventing jarring layout shifts.

**404 Page** — Unknown routes redirect to a styled Not Found page with a return link.

---

## 6. Pages & Components

### Common Components

| Component | Props | Description |
|-----------|-------|-------------|
| [Button](file:///e:/Desktop/New%20folder/frontend/src/components/common/Button.jsx#3-40) | `variant`, `size`, `icon`, `isLoading` | Primary, secondary, ghost, danger variants |
| [Badge](file:///e:/Desktop/New%20folder/frontend/src/components/common/Badge.jsx#3-18) | `variant` | success, danger, warning, info, neutral |
| [Modal](file:///e:/Desktop/New%20folder/frontend/src/components/common/Modal.jsx#4-79) | `isOpen`, `onClose`, `title`, `size` | Dialog with Escape close, ARIA, backdrop |
| [Spinner](file:///e:/Desktop/New%20folder/frontend/src/components/common/Spinner.jsx#3-18) | `size` | Animated ring (sm/md/lg) |
| [CardSkeleton](file:///e:/Desktop/New%20folder/frontend/src/components/common/Skeleton.jsx#17-29) | — | Pulsing card placeholder |
| [TableSkeleton](file:///e:/Desktop/New%20folder/frontend/src/components/common/Skeleton.jsx#30-47) | `rows` | Pulsing table row placeholders |
| [ErrorBoundary](file:///e:/Desktop/New%20folder/frontend/src/components/common/ErrorBoundary.jsx#3-41) | — | Class component, catches render errors |

---

## 7. API Contract

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/tasks?page=0&size=10` | Paginated task list |
| `GET` | `/api/tasks/:id` | Single task detail |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` | `/api/tasks/:id` | Update task (full or partial) |
| `DELETE` | `/api/tasks/:id` | Delete task |
| `POST` | `/api/tasks/:id/run` | Manually trigger task |
| `GET` | `/api/tasks/stats` | Dashboard KPI stats |
| `GET` | `/api/tasks/:id/executions` | Per-task execution history |
| `GET` | `/api/executions?page=0&size=20` | System-wide execution history |
| `GET` | `/actuator/health` | Backend health check |
| `WS` | `/ws` (STOMP + SockJS) | Real-time execution events |

**Paginated Response Shape**
```json
{
  "content": [...],
  "totalElements": 100,
  "totalPages": 10,
  "numberOfElements": 10
}
```

**Task Object Shape**
```json
{
  "taskId": "uuid",
  "taskName": "Clean Temp Files",
  "cronExpression": "0 0 * * * *",
  "description": "Removes stale temp files",
  "status": "ACTIVE",
  "payload": "{\"dir\": \"/tmp\"}",
  "lastExecutionAt": "2026-03-27T10:00:00Z",
  "nextRunAt": "2026-03-27T11:00:00Z"
}
```

**Execution Object Shape**
```json
{
  "executionId": "uuid",
  "taskName": "Clean Temp Files",
  "status": "SUCCESS",
  "startTime": "2026-03-27T10:00:00Z",
  "duration": 245,
  "nodeId": "worker-node-1"
}
```

---

## 8. State Management

### Zustand Store ([taskStore.js](file:///e:/Desktop/New%20folder/frontend/src/store/taskStore.js))

```
State
├── isDark: boolean              → dark mode ON/OFF
├── toggleDark()                 → flips isDark + updates <html> class
├── searchQuery: string          → global text filter
├── setSearchQuery(q)
├── statusFilter: string         → 'ALL' | 'ACTIVE' | ...
├── setStatusFilter(s)
├── liveUpdates: array           → WebSocket execution events (max 50)
├── addLiveUpdate(event)
├── clearLiveUpdates()
├── apiBaseUrl: string           → persisted API URL
├── wsBaseUrl: string            → persisted WebSocket URL
├── pollingInterval: number      → ms between stats refreshes
└── (setters for each setting)
```

**Persisted keys** (saved to `localStorage` as `orchestrator-ui`):
- `isDark`, `apiBaseUrl`, `wsBaseUrl`, `pollingInterval`

### TanStack Query Keys

| Query | Key |
|-------|-----|
| Task list | `['tasks', page, size]` |
| Single task | `['tasks', id]` |
| Stats | `['stats']` |
| All executions | `['executions', 'all', page, size]` |
| Task executions | `['executions', taskId, page, size]` |
| Health | `['health']` |

---

## 9. Real-Time WebSocket

**Protocol**: STOMP over SockJS  
**Endpoint**: `VITE_WS_BASE_URL` (default: `http://localhost:8080/ws`)  
**Topic subscribed**: `/topic/executions`

**Incoming message payload**
```json
{
  "executionId": "uuid",
  "taskName": "Task Name",
  "status": "SUCCESS | FAILED | RUNNING",
  "duration": 312,
  "timestamp": "2026-03-27T10:00:00Z"
}
```

**Hook lifecycle ([useWebSocket](file:///e:/Desktop/New%20folder/frontend/src/hooks/useWebSocket.js#8-44))**
1. On mount: create STOMP client, activate connection
2. On connect: subscribe to `/topic/executions`
3. On message: parse JSON, call [addLiveUpdate(event)](file:///e:/Desktop/New%20folder/frontend/src/store/taskStore.js#29-33) in Zustand
4. On unmount: deactivate client (cleanup)

---

## 10. Configuration & Environment

Copy [.env.example](file:///e:/Desktop/New%20folder/frontend/.env.example) to `.env.local` and fill in your values:

```env
# REST API root (no trailing slash)
VITE_API_BASE_URL=http://localhost:8080

# STOMP/SockJS WebSocket endpoint
VITE_WS_BASE_URL=http://localhost:8080/ws
```

> These can also be changed at runtime via the **Settings page** — changes are saved to `localStorage` and take effect immediately.

---

## 11. Running & Building

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9

### Install dependencies
```bash
npm install
```

### Start development server
```bash
npm run dev
# → http://localhost:5173
```

### Production build
```bash
npm run build
# → dist/ folder (static files ready to serve)
```

### Preview production build
```bash
npm run preview
```

### Lint
```bash
npm run lint
```

### Serve with Docker (example)
```dockerfile
FROM node:18-alpine AS build
WORKDIR /app
COPY . .
RUN npm ci && npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

---

*Generated: March 2026 · Distributed Task Orchestrator Frontend v1.0.0*
