# 🚀 Distributed Task Orchestrator

A high-performance, scalable, and visually stunning distributed task scheduling and orchestration system built with **Java Spring Boot 3** and **React**.

![Project Preview](file:///C:/Users/Bhavi/.gemini/antigravity/brain/b471ad4f-8072-4082-9fae-96439cc0a205/tasks_verification_1774680221705.png)

## ✨ Features

- **Distributed Scheduling**: Powered by Quartz for reliable task execution across clusters.
- **Real-time Monitoring**: WebSocket-based live execution feed and system health monitoring.
- **RESTful API**: Comprehensive CRUD operations for managing recurring tasks.
- **Premium UI**: Modern Glassmorphism design with a dark-mode first approach.
- **Persistence**: PostgreSQL backend for resilient task and execution history storage.
- **Extensible**: Support for custom JSON payloads for every task.

## 🛠️ Tech Stack

### Backend
- **Core**: Java 21, Spring Boot 3.4.3
- **Scheduling**: Quartz Scheduler (JDBC Job Store)
- **Database**: PostgreSQL
- **Monitoring**: Spring Boot Actuator
- **API**: Spring Web, Maven

### Frontend
- **Framework**: React 18, Vite
- **Styling**: TailwindCSS, Lucide Icons, Glassmorphism
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Communication**: Axios, STOMP/SockJS (WebSockets)

## 🚀 Getting Started

### Prerequisites
- JDK 21
- Node.js & npm
- PostgreSQL (or Docker)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   ```

2. **Backend Setup**
   - Update `backend/src/main/resources/application.yml` with your database credentials.
   - Run the backend:
     ```bash
     cd backend
     mvn spring-boot:run
     ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📖 Related Documents
- [API Documentation](./API_DOCUMENTATION.md)
- [Project Scope & Use Cases](./PROJECT_SCOPE.md)
