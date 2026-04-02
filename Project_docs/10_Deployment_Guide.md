# 10 — Deployment Guide

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Java JDK | 21+ | Run Spring Boot backend |
| Maven | 3.8+ | Build and run Java project |
| Node.js | 18+ | Run Vite frontend |
| npm | 9+ | install frontend dependencies |
| PostgreSQL | 14+ | Application + Quartz database |
| Docker (optional) | 24+ | Run PostgreSQL via docker-compose |

---

## 1. Database Setup

### Option A — Docker (Recommended)

A `docker-compose.yml` is included in `backend/`:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: orchestrator
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: root
    ports:
      - "5432:5432"
```

```bash
cd backend
docker-compose up -d
```

### Option B — Local PostgreSQL

1. Install PostgreSQL 14+
2. Create the database:
```sql
CREATE DATABASE orchestrator;
```
3. The default credentials expected by the app:
   - Host: `localhost:5432`
   - Database: `orchestrator`
   - Username: `postgres`
   - Password: `root`

---

## 2. Backend Setup

### Configuration (`backend/src/main/resources/application.yml`)

```yaml
server:
  port: 8080

spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orchestrator
    username: postgres
    password: root
  jpa:
    hibernate:
      ddl-auto: create        # Auto-creates all tables on startup
  quartz:
    job-store-type: jdbc
    jdbc:
      initialize-schema: always  # Auto-creates Quartz tables

jwt:
  secret: aVeryLongSecretKeyForJwtAuthenticationThatMustBeAtLeast256BitsLong1234567890
  expirationMs: 86400000     # 24 hours
```

> **Note:** `ddl-auto: create` drops and recreates all tables on every restart. For production, change to `ddl-auto: validate` or `update`.

### Run Backend

```bash
cd backend
mvn spring-boot:run
```

**Expected startup output:**
```
  .   ____          _            __ _ _
 /\\ / ___'_ __ _ _(_)_ __  __ _ \ \ \ \
...
Started BackendApplication in 24.4 seconds
Inserting dummy data...
Dummy data inserted successfully!
```

The backend is ready at: http://localhost:8080

**Verify:**
```bash
curl http://localhost:8080/actuator/health
# → {"status":"UP",...}
```

---

## 3. Frontend Setup

### Environment Variables

Create `frontend/.env.local` (copy from `.env.example`):
```env
VITE_API_BASE_URL=http://localhost:8080
VITE_WS_BASE_URL=http://localhost:8080/ws
```

> These can also be changed at runtime via the Settings page — no rebuild needed.

### Install and Run

```bash
cd frontend
npm install
npm run dev
```

**Expected output:**
```
  VITE v5.x  ready in 1666 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

> If port 5173 is busy, Vite automatically uses 5174, 5175, etc.

The frontend is ready at: http://localhost:5173 (or 5174)

---

## 4. First Use

1. Open http://localhost:5174 in your browser
2. Click **"Register here"**
3. Create an account (username, email, password)
4. You are logged in automatically
5. The Dashboard shows 2 pre-seeded tasks and **🟢 Connected**

---

## 5. Production Build

### Frontend (Static Files)
```bash
cd frontend
npm run build
# Output: frontend/dist/  (static HTML/CSS/JS)
```

Serve the `dist/` folder with any static host (Nginx, Vercel, Netlify, S3+CloudFront).

### Backend (JAR)
```bash
cd backend
mvn clean package -DskipTests
java -jar target/backend-*.jar
```

---

## 6. Docker Deployment (Full Stack)

### Backend Dockerfile (example)
```dockerfile
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/backend-*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

### Frontend Dockerfile (example)
```dockerfile
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

### Full `docker-compose.yml` (with all services)
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: orchestrator
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: root
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    ports:
      - "8080:8080"
    depends_on:
      - postgres
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/orchestrator
      SPRING_DATASOURCE_USERNAME: postgres
      SPRING_DATASOURCE_PASSWORD: root

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
```

---

## 7. Environment Variables Reference

### Backend
| Variable | Default | Description |
|----------|---------|-------------|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/orchestrator` | PostgreSQL JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | DB username |
| `SPRING_DATASOURCE_PASSWORD` | `root` | DB password |
| `JWT_SECRET` | (long string) | HMAC-SHA256 signing key (min 256 bits) |
| `JWT_EXPIRATIONMS` | `86400000` | Token TTL in milliseconds |
| `SERVER_PORT` | `8080` | HTTP port |
| `HOSTNAME` | *(auto)* | Used as `nodeId` in execution records |

### Frontend
| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:8080` | Backend REST base URL |
| `VITE_WS_BASE_URL` | `http://localhost:8080/ws` | WebSocket endpoint |

---

## 8. Production Checklist

- [ ] Change `ddl-auto` from `create` to `validate` or `update`
- [ ] Replace JWT secret with a securely generated 256-bit key
- [ ] Restrict `CorsConfig` to exact frontend origin
- [ ] Set `HOSTNAME` env var per deployment node for accurate node tracking
- [ ] Configure HTTPS (SSL/TLS) on both backend and frontend
- [ ] Use a connection pool (HikariCP is already configured)
- [ ] Set up database backups for PostgreSQL
- [ ] Move credentials to environment variables or a secrets manager
- [ ] Enable Spring Boot Actuator security for production endpoints
