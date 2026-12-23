# NexDesk — Enterprise IT Service Management (ITSM) Platform

**NexDesk** is a full-stack, ServiceNow-inspired IT Service Management platform built with **Java 21 + Spring Boot 3**, **React 18 + TypeScript + Tailwind CSS**, **PostgreSQL 16 (Flyway)**, **Redis 7**, and **Docker Compose**.

---

## Key Capabilities

- **Role-Based Access Control (Backend-Enforced):** `ADMIN`, `EMPLOYEE`, and `USER` roles enforced via Spring Security 6, `@PreAuthorize`, and object-level IDOR ownership checks (`TicketSecurityService`).
- **Stateless JWT Auth + Redis Revocation:** BCrypt password hashing (cost 12), signed JWT access tokens, and immediate server-side token denylisting in Redis on logout.
- **Four ITSM Ticket Workflows:**
  - **Incident (`INC`)**: Report, triage, investigate, resolve, close/reopen.
  - **Service Request (`SRQ`)**: Service Catalog launch, approval gate, fulfillment, closure.
  - **Problem (`PRB`)**: Link multiple incidents (`problem_incident_links`), document Root Cause Analysis (RCA), workarounds, and permanent solutions.
  - **Change Request (`CHG`)**: Implementation plan, risk assessment, CAB/Admin approval workflow (`change_approvals`), scheduling, and outcome recording.
- **Incident Record Workspace:** ServiceNow-inspired incident form with caller, contact type, category, service, assignment group, impact, urgency, and priority. Impact and urgency determine priority and SLA; notes, customer-visible comments, related records, and resolution details are managed in tabs.
- **Deterministic Lifecycle State Machine:** `NEW → OPEN → IN_PROGRESS → ON_HOLD → RESOLVED → CLOSED` (plus `REOPENED` for eligible resolved tickets). Invalid transitions return `400 Bad Request`.
- **Internal Notes Isolation:** Internal staff notes (`is_internal = true`) are filtered at the repository/service level and never returned to `USER` accounts.
- **Configurable SLA Engine:** Priority-based response/resolution deadlines, automated breach detection scheduler (`@Scheduled`), and real-time SLA compliance reporting.
- **Enterprise SaaS Frontend:** Collapsible navy sidebar, role-tailored Recharts dashboards, searchable/filterable paginated tables, file attachments, activity timelines, audit logs, and CSV export.

---

## Architecture Overview

```text
[ React + TypeScript + Vite SPA (Nginx) ]
                │  /api/* (Bearer JWT)
                ▼
[ Spring Boot 3.3 / Java 21 REST API ]
  ├── Security Filter Chain (CORS → JwtAuthenticationFilter → RBAC & IDOR Guards)
  ├── Controllers & Bean Validation
  ├── Services (TicketTransitionPolicy, SlaService, FileStorageService, AuditService)
  ├── Spring Data JPA + Flyway (13 normalized PostgreSQL tables)
  └── Redis 7 (JWT revocation denylist)
```

### Normalized Database Tables (`V1__init_schema.sql`)
`roles`, `users`, `ticket_categories`, `sla_policies`, `tickets`, `ticket_comments`, `ticket_attachments`, `ticket_activity_logs`, `ticket_assignments`, `change_approvals`, `problem_incident_links`, `notifications`, `audit_logs`.

---

## Quick Start (Docker Compose)

### Prerequisites
- Docker Desktop (or Docker Engine + Compose v2)

### Run the Complete Stack
```bash
cp .env.example .env
docker compose up --build
```

Once healthy:
- **Frontend Portal:** http://localhost:3000
- **Backend API:** http://localhost:8080/api
- **Health Check:** http://localhost:8080/actuator/health

### Seeded Development Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@nexdesk.io` | `Admin@123` |
| **EMPLOYEE** | `sarah.chen@nexdesk.io` | `Employee@123` |
| **EMPLOYEE** | `marcus.reed@nexdesk.io` | `Employee@123` |
| **USER** | `alex.rivera@nexdesk.io` | `User@123` |
| **USER** | `priya.nair@nexdesk.io` | `User@123` |

---

## Local Development (Without Docker)

### 1. Start PostgreSQL & Redis
Ensure PostgreSQL 16 (database `nexdesk`, user `nexdesk_user`) and Redis 7 are running, or spin up only the backing services:
```bash
docker compose up -d postgres redis
```

### 2. Run Backend (Java 21 + Maven)
```bash
cd backend
mvn spring-boot:run
```

### 3. Run Frontend (Node 20 + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 (Vite proxies `/api` requests to `http://localhost:8080`).

---

## Running Automated Tests

### Backend Tests (Unit, Repository, SLA, Lifecycle, RBAC & IDOR Integration)
```bash
cd backend
mvn test
```
Key verified test cases:
- `TicketTransitionPolicyTest`: Validates allowed transitions and rejects illegal state jumps (e.g., `NEW → CLOSED`).
- `SlaServiceTest`: Validates deadline computation and breach detection.
- `TicketServiceTest`: Verifies end-user internal-note blocking and Change Request approval gates.
- `TicketRepositoryTest`: `@DataJpaTest` verification of overdue queries and ownership counts.
- `SecurityAndTicketIntegrationTest`: Full `MockMvc` tests verifying JWT login/logout revocation, 401/403 responses, IDOR blocking between users, internal note stripping, and no password exposure.

### Frontend Tests (Vitest + React Testing Library)
```bash
cd frontend
npm test -- --run
npm run typecheck
npm run build
```

---

## Core REST API Endpoints

| Domain | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| **Users** | `GET /api/users`, `POST /api/users`, `GET /api/users/{id}`, `PUT /api/users/{id}`, `DELETE /api/users/{id}`, `PUT /api/users/me/profile`, `GET /api/users/employees` |
| **Tickets** | `GET /api/tickets`, `POST /api/tickets`, `GET /api/tickets/{id}`, `PUT /api/tickets/{id}`, `PATCH /api/tickets/{id}/status`, `PATCH /api/tickets/{id}/assign`, `POST /api/tickets/{id}/comments`, `GET /api/tickets/{id}/history`, `POST /api/tickets/{id}/attachments`, `GET /api/tickets/{id}/attachments/{attId}`, `POST /api/tickets/{id}/approvals`, `POST /api/tickets/{id}/link-incident` |
| **Dashboards** | `GET /api/dashboard/admin`, `GET /api/dashboard/employee`, `GET /api/dashboard/user` |
| **SLA & Categories** | `GET/POST/PUT /api/sla/policies`, `GET/POST/PUT /api/categories` |
| **Reports & Audit** | `GET /api/reports/tickets`, `GET /api/reports/employees`, `GET /api/reports/sla`, `GET /api/audit-logs`, `GET /api/notifications` |

---

## Deploying to Google Cloud Platform (GCP)

NexDesk is container-ready for GCP:
1. **Database:** Provision **Cloud SQL for PostgreSQL 16** and configure `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and `SPRING_DATASOURCE_PASSWORD` via **Secret Manager**.
2. **Cache / Revocation:** Provision **Memorystore for Redis** (connected via Serverless VPC Access) and set `SPRING_DATA_REDIS_HOST` and `SPRING_DATA_REDIS_PASSWORD`.
3. **Container Registry:** Build and push `backend` and `frontend` images to **Artifact Registry**.
4. **Compute:** Deploy `nexdesk-backend` and `nexdesk-frontend` to **Cloud Run**, updating `CORS_ALLOWED_ORIGINS` and `VITE_API_BASE_URL` to your Cloud Run backend URL (or routing `/api/*` via an External HTTPS Load Balancer).
5. **Secrets:** Rotate `JWT_SECRET` using a 64-byte Base64 value stored in Secret Manager.
