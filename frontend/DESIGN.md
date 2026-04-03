# Educational Institution Admin Dashboard - Technical Blueprint

## A. System Architecture

### High-Level Architecture

```mermaid
graph TD
    Client[Web Client (React + Vite)]
    LB[Load Balancer / Nginx]
    API[Backend API (Node.js + Express)]
    DB[(Database - PostgreSQL/SQLite)]
    Auth[Auth Service (JWT)]
    Logs[Audit Log Service]

    Client -->|HTTPS| LB
    LB --> API
    API -->|Read/Write| DB
    API -->|Verify| Auth
    API -->|Log Events| Logs
```

### Service Interaction
1.  **Client Layer**: React SPA handling UI, state (Zustand), and API communication (TanStack Query).
2.  **API Layer**: Express.js REST API serving as the central gateway. Handles routing, validation, and controller logic.
3.  **Service Layer**: Business logic decoupled from HTTP transport.
    -   `AuthService`: Handles login, token generation, password hashing.
    -   `UserService`: Manages staff/student data.
    -   `SecurityService`: Monitors IP logs, failed logins, and alerts.
4.  **Data Layer**: Relational database (SQLite for MVP, PostgreSQL for Prod) accessed via raw SQL or Query Builder (e.g., Kysely/Knex) for type safety.

## B. Data Model Design

### Entities
1.  **Users**: Central identity table.
2.  **Roles**: RBAC definitions (Admin, Staff, Security, Student).
3.  **Profiles**: Extended data for students/staff.
4.  **AuditLogs**: Security and action history.
5.  **LoginAttempts**: Tracking for security monitoring.
6.  **Alerts**: System generated security warnings.

### Schema Sketches

**Users**
- `id` (UUID/Integer)
- `email` (Unique, String)
- `password_hash` (String)
- `role` (Enum: 'ADMIN', 'STAFF', 'SECURITY', 'STUDENT')
- `is_active` (Boolean)
- `created_at` (Timestamp)

**Profiles**
- `user_id` (FK -> Users.id)
- `full_name` (String)
- `student_id` (String, Nullable)
- `enrollment_date` (Date)
- `status` (Enum: 'ACTIVE', 'SUSPENDED', 'GRADUATED')

**AuditLogs**
- `id` (UUID)
- `user_id` (FK -> Users.id, Nullable for system events)
- `action` (String)
- `resource` (String)
- `ip_address` (String)
- `timestamp` (Timestamp)

**LoginAttempts**
- `id` (UUID)
- `email` (String)
- `ip_address` (String)
- `success` (Boolean)
- `timestamp` (Timestamp)

## C. API Contract Outline

### Auth Endpoints
- `POST /api/auth/login`: Authenticate and receive HttpOnly cookie (RefreshToken) + AccessToken.
- `POST /api/auth/logout`: Clear cookies.
- `POST /api/auth/refresh`: Get new AccessToken using RefreshToken.
- `GET /api/auth/me`: Get current user context.

### User Management
- `GET /api/users`: List users (pagination, filter).
- `POST /api/users`: Create new user.
- `GET /api/users/:id`: Get details.
- `PATCH /api/users/:id`: Update details/role.
- `DELETE /api/users/:id`: Deactivate user.

### Security Monitoring
- `GET /api/security/logs`: View audit logs.
- `GET /api/security/alerts`: View active alerts.
- `POST /api/security/alerts/:id/resolve`: Mark alert as resolved.
- `GET /api/security/stats`: Dashboard stats (failed logins, active sessions).

## D. MVP Feature Breakdown

### Phase 1: MVP (Weeks 1-4)
- **Week 1**: Project setup, Database schema, Auth system (Login/Logout/Me).
- **Week 2**: User Management (CRUD), RBAC Middleware.
- **Week 3**: Security Logging (Audit logs, Login tracking), Basic Dashboard UI.
- **Week 4**: Student Profiles, Frontend integration, Polish.

### Phase 2: Enhancements (Weeks 5-8)
- Advanced Reporting/Export.
- Real-time Notifications (WebSockets).
- 2FA / MFA.
- Detailed Activity Graphs.

## E. Starter Project Skeletons

### Frontend (`/src`)
```
src/
├── components/
│   ├── common/       # Buttons, Inputs, Cards
│   ├── layout/       # Sidebar, Navbar, AuthLayout
│   └── dashboard/    # Widgets, Charts
├── hooks/            # Custom React hooks (useAuth, useUsers)
├── lib/              # Utilities (axios instance, formatting)
├── pages/            # Route components
│   ├── auth/
│   ├── admin/
│   └── student/
├── services/         # API calls
├── store/            # State management (Zustand)
└── types/            # TypeScript interfaces
```

### Backend (`/server`)
```
server/
├── config/           # Database config, Env vars
├── controllers/      # Request handlers
├── middleware/       # Auth, RBAC, Validation, Error handling
├── routes/           # Route definitions
├── services/         # Business logic
├── database/         # Migrations, Seeds, Schema
└── utils/            # Helper functions (Logger, Hash)
```

## F. Example Code Snippets

*(See implemented files in `server/` and `src/` for actual code)*

## G. Deployment Guide

1.  **Environment Variables**:
    -   `PORT`: 3000
    -   `JWT_SECRET`: Secure random string.
    -   `DATABASE_URL`: Path to SQLite (MVP) or Postgres URL (Prod).

2.  **Docker**:
    -   Multi-stage build.
    -   Stage 1: Build Frontend (Vite build).
    -   Stage 2: Build Backend (TS -> JS).
    -   Stage 3: Runner (Alpine Node, serve static + API).

3.  **Production**:
    -   Use a reverse proxy (Nginx) for SSL termination.
    -   Set `NODE_ENV=production`.
    -   Run database migrations on startup.

## H. Success Criteria
-   Admin can log in and create a Staff user.
-   Staff can create a Student profile.
-   Security Officer can view a log of the Admin's login.
-   Unauthorized access to Admin routes returns 403.
-   Frontend loads under 2s (LCP).

## I. Risk Analysis
-   **Security**: JWT theft. *Mitigation*: Short-lived access tokens, HttpOnly refresh cookies.
-   **Data**: Accidental deletion. *Mitigation*: Soft deletes (`is_active` flag) instead of hard deletes.
-   **Performance**: Large log tables. *Mitigation*: Partitioning log tables by month (Phase 2).
