# Muthupandi C – Dynamic Full-Stack Developer Portfolio

A production-ready, dynamic, animated personal portfolio web application built for **Muthupandi C** (B.Tech IT, AAA College of Engineering and Technology, Sivakasi). Every section—profile, skills, projects, internships, education, certificates, achievements, resume PDFs, contact details, theme, and SEO metadata—is stored in **MySQL** and managed exclusively by the portfolio owner via a protected **Admin Dashboard**.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, React Router v6
- **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.0, PyMySQL, Alembic, Pydantic v2
- **Database**: MySQL 8.0+ / 9.2
- **Security**: Argon2id password hashing, JWT in `HttpOnly` cookies, Refresh token rotation, CSRF double-submit token (`X-CSRF-Token`), RBAC (`owner`/`admin`), sliding-window rate limiting, anti-spam honeypot, magic-byte file upload validation

---

## Folder Structure

```text
Portfilo/
├── backend/
│   ├── alembic/                  # Alembic migrations
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py           # require_admin RBAC & CSRF dependency
│   │   │   └── v1/
│   │   │       ├── auth.py       # Login, logout, refresh, session status
│   │   │       ├── public.py     # Public GET endpoints, resume download, contact form
│   │   │       └── admin.py      # Full CRUD, uploads, reorder, inbox, settings
│   │   ├── core/                 # Config, DB engine, security, rate limiter, storage
│   │   ├── models/portfolio.py   # 12 SQLAlchemy ORM tables
│   │   ├── schemas/portfolio.py  # Pydantic v2 validation schemas
│   │   ├── services/             # Seeding & SMTP email notifications
│   │   └── main.py               # FastAPI app, CORS, static uploads, robots.txt, sitemap.xml
│   ├── database/schema.sql       # Standalone MySQL DDL script
│   ├── tests/                    # Pytest security & API test suite
│   ├── .env.example
│   ├── requirements.txt
│   └── run_seed.py
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── api/                  # Fetch client with CSRF & cookie refresh
│   │   ├── components/           # Common UI, layout, and 11 admin CRUD panels
│   │   ├── context/              # Auth, Settings/Theme/SEO, Toast providers
│   │   ├── pages/
│   │   │   ├── public/           # Home, About, Skills, Projects, Details, Experience, Education, Certificates, Achievements, Contact, 404
│   │   │   └── admin/            # AdminLoginPage, ProtectedAdminRoute, AdminDashboardPage
│   │   └── types/portfolio.ts
│   ├── .env.example
│   └── package.json
├── docs/ARCHITECTURE.md
└── README.md
```

---

## Local Setup & Installation

### 1. Create the MySQL Database

Ensure your MySQL server (e.g., `MySQL92`) is running, then create the database:

```sql
CREATE DATABASE IF NOT EXISTS muthupandi_portfolio
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

You can optionally apply the full DDL directly from `backend/database/schema.sql`, or let Alembic/SQLAlchemy create the tables automatically.

### 2. Configure & Start the Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` and set:
- `DB_USER`, `DB_PASSWORD`, `DB_NAME=muthupandi_portfolio`
- `JWT_SECRET_KEY` (generate a long random secret, e.g., `python -c "import secrets; print(secrets.token_hex(32))"`)
- `ADMIN_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` (your private owner login credentials)
- Optional SMTP settings (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`) if you want contact form email alerts.

Run migrations & seed initial portfolio content + owner account:

```powershell
alembic upgrade head
python run_seed.py
uvicorn app.main:app --reload --port 8000
```

### 3. Configure & Start the Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open:
- **Public Portfolio**: `http://localhost:5173`
- **Admin Login**: `http://localhost:5173/admin/login`
- **Admin Dashboard**: `http://localhost:5173/admin/dashboard`

---

## Running Automated Tests

Backend security, RBAC, CSRF, spam protection, upload validation, and CRUD tests:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

Frontend TypeScript check & production bundle build:

```powershell
cd frontend
npm run build
```

---

## Production Deployment Checklist

1. Build the frontend static bundle (`cd frontend && npm run build`) and serve `frontend/dist` via Nginx, Cloudflare Pages, or Vercel (configuring SPA fallback to `index.html`).
2. Run the FastAPI backend behind Gunicorn/Uvicorn workers + HTTPS reverse proxy (Nginx / Caddy / Render / Railway).
3. In `backend/.env` for production:
   - Set `ENVIRONMENT=production` and `DEBUG=false`
   - Set `COOKIE_SECURE=true` (requires HTTPS)
   - Set `FRONTEND_URL` and `CORS_ORIGINS` to your live domain (e.g., `https://muthupandi.dev`)
   - Use a strong 64-character `JWT_SECRET_KEY` and a dedicated least-privilege MySQL user.
4. Persist `backend/uploads/` on durable disk/volume storage (or mount an object storage bucket).
