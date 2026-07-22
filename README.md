# ⚡ IncidentAI — AI-Powered Incident Management Platform

A full-stack, production-grade incident management platform with real-time collaboration, WebSocket-based live updates, Redis Pub/Sub messaging, and AI-powered postmortem generation via Spring AI.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Nginx (Reverse Proxy :80)                 │
└───────────────┬─────────────────────────┬───────────────────┘
                │                         │
        ┌───────▼──────┐          ┌───────▼──────┐
        │  React.js    │          │ Spring Boot  │
        │  Frontend    │◄─STOMP──►│   Backend    │
        │  TypeScript  │          │  REST + WS   │
        └──────────────┘          └───────┬──────┘
                                          │
                            ┌─────────────┼─────────────┐
                            │             │             │
                     ┌──────▼───┐  ┌──────▼───┐  ┌─────▼─────┐
                     │PostgreSQL│  │  Redis   │  │Spring AI  │
                     │   :5432  │  │   :6379  │  │(GPT-4o /  │
                     │          │  │Cache +   │  │ Gemini)   │
                     └──────────┘  │ Pub/Sub  │  └───────────┘
                                   └──────────┘
```

## ✨ Features

| Feature | Description |
|---|---|
| 🚨 **Incident Tracking** | Create, update, filter, and track incidents by severity and status |
| 💬 **Real-time Collaboration** | Live comments and incident updates via WebSocket (STOMP/SockJS) |
| 🤖 **AI Root Cause Analysis** | Spring AI generates detailed root cause analysis on demand |
| 📋 **AI Postmortem Reports** | Auto-generate structured postmortems with 6 sections |
| 🛡️ **Mitigation Planning** | AI-powered immediate and long-term mitigation recommendations |
| 📊 **Dashboard Metrics** | Real-time charts for incidents by severity and status (Recharts) |
| 🔐 **JWT Authentication** | Stateless auth with role-based access (ADMIN, RESPONDER, VIEWER) |
| ⚡ **Redis Pub/Sub** | Scalable real-time events across distributed instances |
| 🗂️ **Redis Caching** | Dashboard metrics cached with 60s TTL |
| 📜 **Audit Timeline** | Full change history for every incident |
| 🐳 **Docker Compose** | One-command startup for all services |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Java 21, Spring Boot 3.3.4 |
| **AI** | Spring AI 1.0.0 (OpenAI GPT-4o-mini / configurable for Gemini) |
| **Database** | PostgreSQL 16 with Flyway migrations |
| **Cache / PubSub** | Redis 7 (Lettuce client) |
| **Real-time** | Spring WebSocket (STOMP over SockJS) |
| **Auth** | Spring Security + JWT (jjwt 0.12) |
| **Frontend** | React 18, TypeScript, Vite |
| **State** | Zustand + TanStack React Query |
| **Charts** | Recharts |
| **Styling** | Vanilla CSS with CSS variables (dark mode) |
| **Container** | Docker Compose + Nginx |

---

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose installed
- An OpenAI API key (for AI features — optional, falls back gracefully)

### 1. Clone & Configure

```bash
git clone <your-repo-url>
cd ai-incident-platform
```

### 2. Set your API key (optional for AI features)

```bash
# Linux/macOS
export OPENAI_API_KEY=sk-your-actual-key-here

# Windows PowerShell
$env:OPENAI_API_KEY="sk-your-actual-key-here"
```

### 3. Start everything

```bash
docker-compose up --build
```

Services start at:
| Service | URL |
|---|---|
| 🖥️ Frontend | http://localhost:3000 |
| 🔌 Backend API | http://localhost:8080/api |
| 🌐 Nginx Proxy | http://localhost:80 |
| 🗄️ PostgreSQL | localhost:5432 |
| ⚡ Redis | localhost:6379 |

### 4. Default Login Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@incident.io` | `password123` |
| Responder | `alice@incident.io` | `password123` |
| Viewer | `bob@incident.io` | `password123` |

---

## 💻 Local Development

### Backend

```bash
cd backend

# Requires PostgreSQL and Redis running locally (or via Docker)
docker-compose up postgres redis -d

mvn spring-boot:run
# Backend starts at http://localhost:8080/api
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Frontend starts at http://localhost:5173 (proxied to backend)
```

---

## 📡 REST API Reference

### Authentication
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Login, returns JWT |
| POST | `/api/auth/register` | Public | Register new user |

### Incidents
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/incidents` | Any | List with filter/search/pagination |
| POST | `/api/incidents` | ADMIN, RESPONDER | Create incident |
| GET | `/api/incidents/{id}` | Any | Get incident details |
| PUT | `/api/incidents/{id}` | ADMIN, RESPONDER | Update incident |
| DELETE | `/api/incidents/{id}` | ADMIN | Delete incident |
| POST | `/api/incidents/{id}/comments` | ADMIN, RESPONDER | Add comment |
| GET | `/api/incidents/{id}/comments` | Any | Get comments |
| GET | `/api/incidents/{id}/timeline` | Any | Get audit timeline |
| POST | `/api/incidents/{id}/postmortem/generate` | ADMIN, RESPONDER | **AI: Generate postmortem** |
| POST | `/api/incidents/{id}/root-cause` | ADMIN, RESPONDER | **AI: Root cause analysis** |
| POST | `/api/incidents/{id}/mitigation` | ADMIN, RESPONDER | **AI: Mitigation plan** |

### Dashboard
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/dashboard/metrics` | Any | Cached aggregated metrics |

### Teams
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/teams` | Any | List all teams |
| GET | `/api/teams/{id}` | Any | Get team details |

---

## 🔌 WebSocket Endpoints

Connect to: `ws://localhost:8080/ws` (SockJS + STOMP)

| Destination | Direction | Description |
|---|---|---|
| `/topic/incidents` | Subscribe | All incident CRUD updates |
| `/topic/incidents/{id}` | Subscribe | Specific incident updates |
| `/topic/comments/{id}` | Subscribe | Live comments for an incident |
| `/user/queue/notifications` | Subscribe | Per-user notifications |

### Message Format
```json
{
  "action": "CREATED|UPDATED|DELETED",
  "incident": { ...IncidentDto }
}
```

---

## 🤖 AI Configuration

### OpenAI (Default)
```yaml
# application.yml
spring:
  ai:
    openai:
      api-key: sk-your-api-key
      chat:
        options:
          model: gpt-4o-mini   # or gpt-4o for better quality
          temperature: 0.7
          max-tokens: 2048
```

### Google Gemini (Alternative)
```yaml
# Add vertex AI Gemini starter to pom.xml, then:
spring:
  ai:
    vertex:
      ai:
        gemini:
          project-id: your-gcp-project-id
          location: us-central1
          chat:
            options:
              model: gemini-1.5-flash
```

> 💡 Without an API key, AI features gracefully return a placeholder postmortem so the rest of the app still works.

---

## 🗄️ Database Schema

```sql
users         -- id, name, email, password, role, created_at
teams         -- id, name, description
team_members  -- team_id, user_id (many-to-many)
incidents     -- id, title, description, severity, status, reporter_id, assignee_id, team_id, tags[], affected_services[], created_at, resolved_at
comments      -- id, incident_id, author_id, content, created_at
postmortems   -- id, incident_id, root_cause, timeline, impact, mitigation_steps, lessons_learned, action_items, ai_generated, generated_at
audit_logs    -- id, entity_type, entity_id, action, old_value (jsonb), new_value (jsonb), user_id, created_at
```

Flyway migration file: [`V1__init.sql`](backend/src/main/resources/db/migration/V1__init.sql)

---

## 📁 Project Structure

```
ai-incident-platform/
├── backend/
│   ├── src/main/java/com/incident/platform/
│   │   ├── config/          SecurityConfig, RedisConfig, WebSocketConfig, AIConfig, RedisCacheConfig
│   │   ├── controller/      AuthController, IncidentController, DashboardController, TeamController
│   │   ├── service/         IncidentService, AIService, DashboardService, UserService, WebSocketNotificationService
│   │   ├── repository/      6 JPA repositories
│   │   ├── model/           User, Team, Incident, Comment, Postmortem, AuditLog
│   │   ├── dto/             AuthDtos, IncidentDtos, DashboardMetrics
│   │   └── security/        JwtUtil, JwtAuthFilter, UserDetailsServiceImpl
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/V1__init.sql
├── frontend/
│   └── src/
│       ├── pages/           LoginPage, DashboardPage, IncidentsPage, IncidentDetailPage, NewIncidentPage, PostmortemPage
│       ├── components/      Layout/, Incident/, AI/
│       ├── services/        api.ts, authService.ts, incidentService.ts, websocketService.ts
│       ├── store/           authStore.ts, incidentStore.ts
│       ├── hooks/           useWebSocket.ts
│       └── types/           index.ts
├── nginx/nginx.conf
├── docker-compose.yml
└── README.md
```

---

## 🎨 UI Screenshots

### Dashboard
- Metric cards (Total, Active, Resolved, Critical, Avg Resolution)
- Bar chart — incidents by severity
- Donut chart — incidents by status
- Recent incidents table with click-through

### Incident List
- Severity-color-coded incident cards
- Search + severity/status filters
- Pagination

### Incident Detail
- Real-time comments (live via WebSocket)
- Inline status editor
- AI Root Cause Analysis panel
- AI Mitigation Plan panel
- Audit timeline sidebar

### AI Postmortem
- Animated AI generation state
- Section navigation (Root Cause, Timeline, Impact, Mitigation, Lessons, Action Items)
- Markdown-rendered AI content
- Regenerate capability

---

## 🔧 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC URL | `jdbc:postgresql://postgres:5432/incident_db` |
| `SPRING_DATASOURCE_USERNAME` | DB username | `incident_user` |
| `SPRING_DATASOURCE_PASSWORD` | DB password | `incident_pass` |
| `SPRING_DATA_REDIS_HOST` | Redis host | `redis` |
| `SPRING_DATA_REDIS_PORT` | Redis port | `6379` |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | *(required)* |
| `SPRING_AI_OPENAI_API_KEY` | OpenAI API key | `sk-placeholder` |
| `APP_CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins | `http://localhost,http://localhost:3000` |

---

## 📝 Resume Talking Points

- **REST APIs**: Full CRUD with pagination, filtering, and search via Spring Data JPA
- **WebSocket**: STOMP over SockJS with Redis Pub/Sub for distributed event broadcasting
- **Redis**: Cache (dashboard metrics, 60s TTL), Pub/Sub (real-time events), Session management
- **Spring AI**: Integrated ChatClient with graceful fallback when API key is absent
- **Security**: JWT stateless auth, BCrypt password hashing, method-level security with `@PreAuthorize`
- **Flyway**: SQL migrations with seed data for instant demo
- **Docker**: Multi-stage builds for both backend and frontend; single `docker-compose up` startup
