# System Architecture & Security Design

## 1. High-Level Architecture

The application follows a strict separation between the **Public & Admin React SPA** and the **FastAPI REST Backend** backed by **MySQL**:

- **Frontend (`frontend/`)**: React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React.
  - All portfolio data is fetched dynamically from `/api/v1/public/*` endpoints.
  - Admin views (`/admin/login`, `/admin/dashboard`) communicate exclusively with `/api/v1/auth/*` and `/api/v1/admin/*` endpoints using `credentials: "include"`.
  - No database credentials, JWT secrets, or admin passwords ever exist in frontend source code.
- **Backend (`backend/`)**: Python 3.11 + FastAPI + SQLAlchemy 2.0 + PyMySQL + Alembic + Argon2id + PyJWT.
  - Enforces server-side Pydantic validation, Role-Based Access Control (`require_admin`), CSRF double-submit verification, sliding-window rate limiting, and magic-byte file upload verification.
- **Database (`MySQL 8+ / 9.2`)**: 12 normalized InnoDB tables using `utf8mb4_unicode_ci`.

## 2. Authentication & Authorization Flow

1. **No Public Registration**: There is no `/register` endpoint. The initial `owner` account is created strictly on the server via `backend/run_seed.py` or startup seeding reading `ADMIN_EMAIL`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` from `backend/.env`.
2. **Password Storage**: Passwords are hashed using **Argon2id** (`argon2-cffi`).
3. **Sign-In (`POST /api/v1/auth/login`)**:
   - Protected by a per-IP sliding-window rate limiter (`8 requests / 300s`).
   - Verifies credentials and ensures `is_active = True` and `role IN ('owner', 'admin')`.
   - Sets two `HttpOnly`, `SameSite=Lax` cookies (`portfolio_access_token` 30 min, `portfolio_refresh_token` 7 days) plus a readable `portfolio_csrf_token` cookie.
4. **Protected Endpoint Enforcement (`require_admin`)**:
   - Every `/api/v1/admin/*` route depends on `require_admin`, which validates the JWT signature, expiration, token type (`access`), DB account status, and role.
   - All state-changing methods (`POST`, `PUT`, `PATCH`, `DELETE`) additionally verify that the `X-CSRF-Token` request header matches the `portfolio_csrf_token` cookie using `secrets.compare_digest`.
5. **Draft Preview Isolation**:
   - Public `GET` endpoints return only `is_published = TRUE` rows by default.
   - Passing `?preview=true` reveals draft items **only** when a valid admin cookie is verified on the server (`get_optional_admin`). Anonymous visitors never receive unpublished data.
6. **Upload Security**:
   - Extension allowlists (`png`, `jpg`, `jpeg`, `webp`, `pdf`), maximum file sizes, magic-byte signature verification, UUID filenames, and canonical path traversal checks.
