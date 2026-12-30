# Cloudflare Deployment Guide (Zero-Rewrite Hybrid Setup)

## Why Container + Cloudflare Pages Beats Rewriting to JS Workers

Standard Cloudflare Workers run on V8 isolates and do **not** natively run Python FastAPI + `asyncpg` + Argon2 (`pwdlib[argon2]`) + local filesystem uploads. Keeping the existing backend in a lightweight Python 3.12 Docker container and deploying the React SPA to **Cloudflare Pages** with a same-origin `/api/*` Pages Function proxy gives you:

- Zero backend rewrite — all SQLAlchemy 2.1 async logic, Alembic migrations, Argon2 hashing, NLP parser, CSV importer, and `pytest` suite stay intact.
- Same-origin `HttpOnly`, `SameSite=Lax` auth cookies with zero cross-site cookie blocking.
- Global edge CDN delivery for the Vite/React bundle.
- Optional persistent **Cloudflare R2** object storage for More → Images uploads.

---

## Step 1 — Provision Managed PostgreSQL (TLS/SSL)

Create a PostgreSQL 16/17 database on **Neon**, **Supabase**, or **Render Postgres** using a **strong generated password** (never reuse local development passwords).

`backend/app/core/config.py` and `backend/alembic/env.py` automatically:
- Convert `postgres://` or `postgresql://` → `postgresql+asyncpg://`
- Translate `?sslmode=require` into `asyncpg` `connect_args={"ssl": "require"}`
- Strip unsupported `channel_binding` libpq parameters
- Escape `%` characters in URL-encoded passwords for Alembic ConfigParser

---

## Step 2 — (Optional) Configure Cloudflare R2 for Image Uploads

Container filesystems are ephemeral. To persist More → Images uploads across restarts:
1. Create an R2 bucket in the Cloudflare dashboard.
2. Generate an R2 API token with Object Read & Write permissions.
3. Install `boto3` in the backend image (add `boto3>=1.35.0` to `backend/requirements.txt`).
4. Set these backend environment variables:
   - `STORAGE_BACKEND=r2`
   - `R2_ENDPOINT_URL=https://<account-id>.r2.cloudflarestorage.com`
   - `R2_ACCESS_KEY_ID=<key-id>`
   - `R2_SECRET_ACCESS_KEY=<secret>`
   - `R2_BUCKET=<bucket-name>`

---

## Step 3 — Deploy Backend Container (`backend/Dockerfile`)

Deploy `backend/` as a Docker web service on **Render**, **Railway**, **Fly.io**, or **Cloudflare Containers**.

`backend/start.sh` automatically runs:
1. `python -m alembic upgrade head`
2. `python -m app.db.seed` (only if `RUN_SEED=true`)
3. `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`

### Required Backend Env Vars
| Variable | Production Value |
|---|---|
| `ENVIRONMENT` | `production` |
| `DATABASE_URL` | `postgresql+asyncpg://...` (or provider `postgres://...?sslmode=require`) |
| `SECRET_KEY` | Strong random 48+ byte secret (`python -c "import secrets; print(secrets.token_urlsafe(48))"`) |
| `COOKIE_SECURE` | `true` (also defaults to `true` when `ENVIRONMENT=production`) |
| `COOKIE_SAMESITE` | `lax` (same-origin via Pages Function proxy) |
| `CORS_ORIGINS` | `["https://<your-pages-domain>.pages.dev"]` |
| `RUN_SEED` | `true` for first boot only, then set to `false` |
| `STORAGE_BACKEND` | `local` (ephemeral) or `r2` (persistent) |

Use `GET /health` for liveness checks and `GET /ready` for database readiness checks (`SELECT 1`).

---

## Step 4 — Deploy Frontend on Cloudflare Pages

### Option A: Git Integration
- **Framework preset**: Vite
- **Root directory**: `frontend`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Node version**: `NODE_VERSION=22`
- **Environment variable**: `BACKEND_ORIGIN=https://<your-backend-url>` (no trailing slash)

### Option B: Direct CLI Deploy
```powershell
cd frontend
npm ci
npm run build
npx wrangler pages deploy dist --project-name=magnus-portal
```
Then set `BACKEND_ORIGIN` under **Pages → Settings → Environment variables**.

Deep links work via [frontend/public/_redirects](../frontend/public/_redirects) (`/* /index.html 200`), and API requests are proxied same-origin by [frontend/functions/api/[[path]].ts](../frontend/functions/api/[[path]].ts) preserving `Cookie`, `Set-Cookie` (multiple cookies), `Authorization`, `Content-Type`, query params, and HTTP methods.

---

## Post-Deploy Verification Checklist
- [ ] `GET https://<backend>/health` → `200 {"status": "ok"}`
- [ ] `GET https://<backend>/ready` → `200 {"status": "ready", "database": "connected"}`
- [ ] `GET https://<pages-domain>/employees` loads SPA cleanly (no 404)
- [ ] Login via UI sets `HttpOnly`, `Secure`, `SameSite=Lax` cookies (`magnus_access_token`, `magnus_refresh_token`)
- [ ] `GET /api/v1/employees` and `GET /api/v1/dashboard/summary` return seeded data
- [ ] Change `RUN_SEED` back to `false` after initial boot and rotate demo passwords in production
