# Magnus Platform — Implementation Plan

Upgrading the workspace in-place into a production-grade clone and upgrade of the **JALA Academy Magnus Employee Management Portal** (`http://magnus.jalatechnologies.com`).

> **Note on `MORE_MENU_ITEMS_OVERRIDE`:** Left blank, so we implement the full default 11-module Magnus interactive suite in `features/more/` backed by `/api/v1/more/*`.

---

## 1. Architecture Diagram

```mermaid
flowchart LR
  subgraph Client["Frontend (React 19.3 + Vite 8 + Tailwind v4)"]
    UI["shadcn/ui + AppShell\n(CollapsibleSidebar + Topbar)"]
    TQ["TanStack Query + Table v9\n(start/end pinning, localStorage order)"]
    API["Typed Fetch Client\n(HttpOnly Cookies + Auto Refresh)"]
    UI --> TQ --> API
  end

  subgraph Backend["Backend (FastAPI + SQLAlchemy 2.1 Async)"]
    MW["CORS · Request Logging · Rate Limiter · Error Handlers"]
    R["api/v1/ Routers\n(auth, employees, more, subscriptions, analytics, admin)"]
    S["services/\n(Auth, Employee, CSV, NLP Filter, Storage, Audit, Analytics)"]
    REPO["repositories/\n(Pure async SA 2.1 queries, zero commits)"]
    DB[("PostgreSQL 17\n(SQLite aiosqlite for pytest)")]
    FS[("Local Storage Abstraction\n(backend/app/uploads/)")]

    MW --> R --> S --> REPO --> DB
    S --> FS
  end

  API -->|"/api/v1/*"| MW
```

---

## 2. Database Schema Summary

| Table | Key Columns | Purpose |
|---|---|---|
| `users` | `id (UUID)`, `email`, `full_name`, `hashed_password`, `role (admin\|hr\|employee)`, `is_active`, `last_login_at` | Portal user accounts (Argon2 hashed passwords) |
| `refresh_tokens` | `id`, `user_id (FK)`, `token_hash (SHA-256)`, `expires_at`, `revoked_at`, `user_agent` | Secure rotating refresh tokens |
| `password_reset_tokens` | `id`, `user_id (FK)`, `token_hash`, `expires_at`, `used_at` | Forgot/reset password workflow (token hash stored) |
| `departments` | `id`, `name`, `code`, `description`, `is_active` | Organizational units |
| `job_roles` | `id`, `title`, `code`, `level`, `department_id (FK)` | Standardized roles & seniority |
| `skills` | `id`, `name (unique)`, `category` | Normalized skill catalog |
| `employee_skills` | `employee_id (FK)`, `skill_id (FK)` (composite PK) | M2M link between employees and skills |
| `employees` | `id`, `employee_code`, `first_name`, `last_name`, `email`, `mobile`, `dob`, `gender`, `address`, `country`, `city`, `status`, `employment_type`, `hire_date`, `salary`, `notes`, `department_id`, `role_id`, `manager_id` | Core employee directory |
| `audit_logs` | `id`, `actor_id (FK)`, `actor_email`, `action`, `entity_type`, `entity_id`, `details (JSON)`, `ip_address`, `created_at` | Immutable audit trail |
| `subscription_plans` | `id`, `code (free\|pro\|enterprise)`, `name`, `monthly_price`, `max_employees`, `csv_import_enabled`, `nlp_search_enabled`, `features (JSON)` | Mock SaaS entitlement plans |
| `user_subscriptions` | `id`, `user_id (FK)`, `plan_id (FK)`, `status`, `started_at`, `expires_at` | Active subscription per user/workspace |
| `uploaded_files` | `id`, `filename`, `stored_name`, `content_type`, `size_bytes`, `caption`, `uploaded_by (FK)`, `created_at` | Metadata for More → Images module |

---

## 3. API Endpoint Map (`/api/v1`)

| Group | Method & Path | Access | Description |
|---|---|---|---|
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/admin/login` | Public (rate-limited) | Issue `HttpOnly` access + refresh cookies & Bearer tokens |
| | `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Cookie / Auth | Rotate refresh token, revoke session, current user |
| | `POST /auth/forgot-password`, `POST /auth/reset-password` | Public (rate-limited) | Generate dev reset token / consume reset token |
| **Employees** | `GET /employees`, `POST /employees`, `GET /employees/{id}`, `PATCH /employees/{id}`, `DELETE /employees/{id}` | Auth / HR+Admin mutate | Paginated CRUD, multi-facet filters, sorting, M2M skills |
| | `POST /employees/parse-query` | Auth | NLP natural-language filter parser (e.g. `active engineers in Hyderabad with Python`) |
| | `GET /employees/export`, `POST /employees/import` | Auth / HR+Admin | Streaming CSV export & validated bulk CSV import with per-row error report |
| **Org** | `GET/POST/PATCH/DELETE /departments`, `/roles`, `GET /skills` | Auth / HR+Admin mutate | Departments, job roles, skill catalog |
| **Analytics** | `GET /analytics/summary`, `GET /analytics/skills`, `GET /analytics/activity` | Auth | Dashboard KPIs, department & skill distribution, recent audit feed |
| **More** | `GET /more/autocomplete?q=&scope=` | Auth | Live DB autocomplete across employees, skills, cities, countries |
| | `GET /more/images`, `POST /more/images`, `GET /more/images/{id}/content`, `DELETE /more/images/{id}` | Auth | Real image upload/serve/delete via storage abstraction |
| | `GET /more/modules` | Auth | Metadata for the 11 Magnus More modules |
| **Subscriptions** | `GET /subscriptions/plans`, `GET /subscriptions/current`, `POST /subscriptions/change` | Auth | Mock plans & entitlement checks |
| **Admin** | `GET /admin/users`, `PATCH /admin/users/{id}`, `GET /admin/audit-logs`, `GET /admin/stats` | Admin only | User role/status mgmt, audit log explorer, system stats |

---

## 4. Target Monorepo File Tree

```text
├── AGENTS.md
├── README.md
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── pyproject.toml
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/versions/0001_initial_schema.py
│   ├── app/
│   │   ├── main.py
│   │   ├── core/          # config.py, security.py, logging.py, exceptions.py, rate_limit.py
│   │   ├── db/            # base.py, session.py, seed.py
│   │   ├── models/        # user.py, department.py, role.py, employee.py, skill.py, audit_log.py, token.py, subscription.py, uploaded_file.py
│   │   ├── schemas/       # common.py, auth.py, employee.py, more.py, analytics.py, subscription.py, admin.py
│   │   ├── repositories/  # pure async SA 2.1 repositories
│   │   ├── services/      # auth, employee, csv, nlp_filter, storage, audit, analytics, subscription, admin, more
│   │   ├── api/deps.py
│   │   ├── api/v1/        # auth, employees, departments, roles, more, subscriptions, analytics, admin
│   │   └── uploads/       # gitignored local storage root
│   └── tests/             # conftest.py, test_auth.py, test_employees.py, test_csv_import.py, test_more.py, test_admin_subscriptions.py
└── frontend/
    ├── package.json, vite.config.ts, tsconfig.json
    ├── e2e/               # Playwright specs (auth, employees, more)
    └── src/
        ├── components/ui/         # shadcn/ui React 19 primitives
        ├── components/layout/     # AppShell, CollapsibleSidebar, Topbar, ThemeToggle
        ├── components/employees/  # EmployeeDataTable (TanStack v9), EmployeeForm, ImportDialog, DetailDrawer
        ├── features/
        │   ├── auth/              # Login, AdminLogin, Register, ForgotPassword, ResetPassword
        │   ├── dashboard/         # KPIs, skill & dept charts, audit feed
        │   ├── employees/         # Directory + NLP bar + CSV import/export + Detail route
        │   ├── more/              # 11 modular Magnus interactive showcase pages
        │   ├── subscription/      # Plans & entitlement controls
        │   └── admin/             # Users, Audit Logs, System Stats
        ├── lib/                   # api.ts (refresh interceptor), queryClient.ts, utils.ts
        └── routes/                # ProtectedRoute, RoleRoute, router.tsx
```

---

## 5. Sequential Execution Phases
1. **Phase 1 — Foundation & Infra:** `docker-compose.yml`, `.env.example`, `backend/app/core/*`, `backend/app/db/*`
2. **Phase 2 — Models, Migration & Seed:** All SQLAlchemy 2.1 models, clean `0001_initial_schema.py`, rich idempotent `app/db/seed.py`
3. **Phase 3 — Repositories, Services & API v1:** Full layered backend with refresh tokens, forgot/reset password, CSV import/export, NLP filter parser, storage abstraction, audit logs, subscriptions, analytics, admin
4. **Phase 4 — Backend Test Suite:** `pytest` covering auth, refresh rotation, RBAC, employees, NLP parser, CSV import/export, More uploads/autocomplete, subscriptions, admin
5. **Phase 5 — Frontend Foundation & Layout:** TanStack Query, typed API client with refresh interceptor, `AppShell` with `CollapsibleSidebar`, `Topbar`, `ThemeToggle`, `ProtectedRoute`, `RoleRoute`
6. **Phase 6 — Frontend Feature Modules:** Auth (5 views), Dashboard, Employees (+ NLP filter + CSV Import Dialog + Detail Drawer), More (11 interactive Magnus modules), Subscription, Admin
7. **Phase 7 — Verification & E2E:** `pytest`, Alembic migration + seed test, `tsc --noEmit`, `npm run build`, live HTTP smoke verification, and Playwright `e2e/` specs
