# 🎯 Project Scope & Use Case Analysis

## 📌 Project Overview
The **Distributed Task Orchestrator** is a centralized system designed to manage, schedule, and monitor recurring background jobs across a distributed environment. Unlike simple cron jobs, this orchestrator provides a visual dashboard, persistence, and real-time observability.

## 🏢 Business Use Cases

### 1. E-commerce: Automated Promotions
- **Scenario**: A marketing team wants to enable a discount at midnight every Friday and disable it at midnight on Sunday.
- **Solution**: Schedule two tasks with the orchestrator that trigger the promotion-service API with specific payloads.

### 2. Data Engineering: Daily Syncs
- **Scenario**: Syncing customer data from a production database to an analytics warehouse every 4 hours.
- **Solution**: Use the Orchestrator to trigger ETL jobs, monitoring failures in real-time on the live feed.

### 3. System Maintenance: Cache Clearing
- **Scenario**: Clearing application cache once a day during low-traffic hours.
- **Solution**: A scheduled task sends a "CLEAN_CACHE" payload to worker nodes.

---

## 📐 Architecture & Scope

### In-Scope
- **Quartz Cluster Management**: Ensuring only one node runs a job at a time using JDBC job stores.
- **Observability**: Providing transparency into what is running, what failed, and how long it took.
- **Dynamic Scheduling**: Modifying cron expressions without code changes or server restarts.
- **Manual Overrides**: Forcing a task to run immediately via the "Run Now" feature.
- **Task Dependencies**: Creating chained tasks (DAG support) where completion of one task triggers its children.

- **Advanced Authentication**: Currently assumes internal network trust (needs JWT/OAuth2 for production).
- **Multi-tenant isolation**: Supporting multiple teams with separate task silos.

---

## 🛠️ Implementation Details
- **Persistence Layer**: Uses JPA and PostgreSQL to store task definitions and execution logs.
- **Concurrency Control**: Quartz JDBC locking prevents race conditions in a multi-node deployment.
- **Frontend Interaction**: Uses React Query for efficient caching and auto-refreshing of the task status.
