# Magnus-Style Employee Management & Portal Platform (v2.0)

Production-grade full-stack clone and upgrade of the JALA Academy Magnus Employee Management Portal.

## Stack
- **Backend (`/backend`)**: FastAPI, SQLAlchemy 2.1 async (`Mapped[]`), Alembic, PostgreSQL 17, Pydantic v2, Argon2 (`pwdlib`), JWT + rotating `HttpOnly` refresh cookies (`SameSite=Lax`) + Bearer compatibility, sliding-window rate limiting, normalized M2M skills, immutable audit logs, CSV import/export, deterministic NLP filter parser, and local file storage abstraction.
- **Frontend (`/frontend`)**: React 19.3, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`, `@theme inline`, `tw-animate-css`), shadcn/ui (`data-slot`, no `forwardRef`), TanStack Query, and TanStack Table v9 (`useTable`, `stockFeatures`, logical `start`/`end` pinning, drag-and-drop column reordering persisted to `localStorage`).

## Quick Start

### Option A: Docker Compose
```powershell
docker compose up --build
```

### Option B: Local Development
#### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Update DATABASE_URL and SECRET_KEY in backend\.env
alembic upgrade head
python -m app.db.seed
uvicorn app.main:app --reload --port 8000
```

#### Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (Swagger UI at `http://localhost:8000/docs`).

## Seed Accounts
| Role | Email | Password | Default Plan |
|---|---|---|---|
| Admin | `admin@magnusportal.com` | `Admin@12345` | Enterprise Suite |
| HR | `hr@magnusportal.com` | `HrManager@12345` | Growth Pro |
| Employee | `employee@magnusportal.com` | `Employee@12345` | Starter Free |
| Training Demo | `training@jalaacademy.com` | `jobprogram` | Growth Pro |

## Verification
```powershell
# Backend tests
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend typecheck & build
cd frontend
npx tsc --noEmit
npm run build

# Playwright E2E (when browsers are installed)
npx playwright test
```

## Cloud Deployment (Cloudflare Pages + Containerized FastAPI)
See [docs/cloudflare_deployment.md](docs/cloudflare_deployment.md) for the full zero-rewrite hybrid deployment guide (Cloudflare Pages + same-origin `/api/*` proxy Function + Dockerized FastAPI + managed PostgreSQL SSL + optional Cloudflare R2 uploads).

## Documentation
- [docs/implementation_plan.md](docs/implementation_plan.md) — Architecture diagram, DB schema, API map
- [docs/cloudflare_deployment.md](docs/cloudflare_deployment.md) — Cloudflare Pages + Docker + R2 deployment guide
