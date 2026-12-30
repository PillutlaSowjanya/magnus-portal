# AGENTS.md — Magnus-Style Employee Management & Portal Platform

## Architecture & Version Rules
- Monorepo layout: `/backend` (FastAPI + SQLAlchemy 2.1 async + Alembic + PostgreSQL) and `/frontend` (React 19.3 + TypeScript + Vite 8 + Tailwind CSS v4 + shadcn/ui).
- Python runtime target: 3.12 or 3.13. Use typed SQLAlchemy 2.1 `Mapped[]` models, Pydantic v2 schemas (`from_attributes=True`), and `pydantic-settings` for config.
- Keep FastAPI routes thin: `routers/` -> `services/` (business logic & transactions) -> `repositories/` (queries) -> `models/`. Never call `session.commit()` inside repository helpers; commit once per use case in the service/route boundary.
- Frontend styling: Tailwind CSS v4 via `@tailwindcss/vite` with `@theme inline` tokens in `src/index.css` and `tw-animate-css` (no `tailwind.config.js`, no `tailwindcss-animate`).
- shadcn/ui React 19 conventions: use `React.ComponentProps<...>` and `data-slot` attributes (no `forwardRef`).
- TanStack Table v9 API: use `useTable` (not `useReactTable`), pass explicit `features` / `stockFeatures`, and use logical `start` / `end` column pinning (not `left` / `right`).

## Data Table UX Standard
- Enterprise tables must use dense, single-line Excel-style rows (`whitespace-nowrap`, compact vertical padding), full-width container utilization, clean horizontal scrolling with zero column overlap, sticky headers, and drag-and-drop column reordering persisted to `localStorage`.

## Security & Verification Rules
- Hash passwords with Argon2/bcrypt (`pwdlib` or `passlib`). Never return password hashes in API responses.
- Store auth tokens in `HttpOnly`, `SameSite=Lax` cookies (plus Bearer support so Swagger `/docs` and Postman work cleanly).
- Every task finishes with passing checks: `pytest` (backend), `npm run build` and `tsc --noEmit` (frontend), and Playwright smoke checks for changed flows.
- Never commit `.env` files, secrets, or uploaded binary files; keep `.env.example` updated.
