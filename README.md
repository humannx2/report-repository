# Report Hub

A GitHub-style hub for reports: upload, organize, search, and download reports
(PDF, DOCX, XLSX, CSV, MD) from one place.

```
report-repository/
├── backend/    # FastAPI + SQLAlchemy + PostgreSQL
└── frontend/   # React + Vite + TypeScript + Tailwind
```

## Quick start

### 1. Backend

The easiest way is Docker Compose (starts Postgres + the API and runs migrations
automatically):

```bash
cd backend
docker compose up --build
```

API is then available at `http://localhost:8000` (interactive docs at `/docs`).

Without Docker:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # for local dev with SQLite, set DATABASE_URL=sqlite+pysqlite:///./reporthub.db
uvicorn app.main:app --reload
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env   # points to http://localhost:8000 by default
npm install
npm run dev
```

Open http://localhost:5173.

## Features (v1)

- Upload reports with title, author, description, and tags
- Browse reports in a responsive card grid
- Debounced search across title, description, and author
- Filter by one or more tags (with usage counts in a sidebar)
- Report detail page with metadata, tag chips, download, and delete
- Light / dark theme

## Architecture

```mermaid
flowchart LR
    Browser["React SPA (Vite)"] -->|"REST + multipart"| API["FastAPI"]
    API -->|"SQLAlchemy"| DB[(Postgres)]
    API -->|"streamed read/write"| Disk["./storage/reports/{uuid}/"]
```

## Deploy

See [DEPLOY_RAILWAY.md](DEPLOY_RAILWAY.md) for step-by-step Railway deployment
(Postgres + backend + frontend + persistent volume).

## Roadmap (post v1)

- Authentication (JWT or session) and per-user uploads
- Versioning: upload a new version of an existing report
- Full-text search over extracted document content
- Public vs private visibility + sharing links
- In-browser previews for PDF / Markdown
