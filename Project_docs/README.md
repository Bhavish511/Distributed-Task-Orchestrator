# Distributed Task Orchestrator — Project Documentation

> A production-quality, full-stack system for scheduling, executing, monitoring, and visualizing distributed tasks in real time.

---

## Document Index

| # | Document | Description |
|---|----------|-------------|
| — | **README.md** *(this file)* | Project overview and doc index |
| 01 | [Project Approach](./01_Project_Approach.md) | Problem statement, goals, design philosophy, tech decisions |
| 02 | [System Architecture](./02_System_Architecture.md) | High-level architecture, component interactions, data flow |
| 03 | [Database Schema](./03_Database_Schema.md) | All entities, columns, relationships, constraints |
| 04 | [Backend Design](./04_Backend_Design.md) | Spring Boot layers — models, services, controllers, Quartz job |
| 05 | [API Reference](./05_API_Reference.md) | Complete REST API — endpoints, request/response shapes, auth |
| 06 | [Security Design](./06_Security_Design.md) | JWT auth flow, Spring Security filter chain, CORS |
| 07 | [Frontend Design](./07_Frontend_Design.md) | React component hierarchy, state management, routing, WebSocket |
| 08 | [Features Guide](./08_Features_Guide.md) | All user-facing features explained with usage instructions |
| 09 | [Phase Evolution](./09_Phase_Evolution.md) | Phase 1 (core) → Phase 2 (enhancements) feature timeline |
| 10 | [Deployment Guide](./10_Deployment_Guide.md) | Local setup, prerequisites, environment config, Docker |
| 11 | [Verification Report](./11_Verification_Report.md) | End-to-end test results with live screenshots |

---

## Quick Start

```bash
# 1. Start PostgreSQL (Docker)
docker-compose up -d

# 2. Start Backend (Spring Boot)
cd backend
mvn spring-boot:run

# 3. Start Frontend (Vite + React)
cd frontend
npm install && npm run dev
```

- **Frontend**: http://localhost:5174
- **Backend API**: http://localhost:8080
- **API Health**: http://localhost:8080/actuator/health

---

## Tech Stack at a Glance

| Layer | Technology |
|-------|-----------|
| Backend | Java 21, Spring Boot 3, Spring Security, Quartz Scheduler |
| Database | PostgreSQL 15, Spring Data JPA / Hibernate |
| Real-time | Spring WebSocket (STOMP over SockJS) |
| Frontend | React 18, TypeScript, Vite 5, TanStack Query, Zustand |
| Styling | Tailwind CSS 3 |
| Auth | JWT (HS256, 24h expiry) |
