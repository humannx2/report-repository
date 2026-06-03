# Report Hub — Backend

FastAPI + SQLAlchemy + PostgreSQL backend for the Report Hub.

## Features

- Upload reports (PDF, DOCX, XLSX, CSV, MD by default)
- List / filter / paginate / search reports by title, description, author, tags
- Detail, download (streamed), and delete
- Tag listing with usage counts

## Endpoints

| Method | Path                              | Purpose                                |
| ------ | --------------------------------- | -------------------------------------- |
| GET    | `/api/health`                     | Health check                           |
| POST   | `/api/reports`                    | Upload a report (multipart/form-data)  |
| GET    | `/api/reports`                    | List reports (`q`, `tag`, `page`, ...) |
| GET    | `/api/reports/{id}`               | Report detail                          |
| GET    | `/api/reports/{id}/download`      | Stream original file                   |
| DELETE | `/api/reports/{id}`               | Delete report (row + file)             |
| GET    | `/api/tags`                       | List tags with usage counts            |

Interactive docs at `http://localhost:8000/docs` once running.

## Run with Docker (recommended)

```bash
docker compose up --build
```

This starts Postgres on `localhost:5432` and the API on `http://localhost:8000`.
Migrations run automatically via `alembic upgrade head`.

## Run locally (without Docker)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # edit DATABASE_URL if needed
# For quick local dev with SQLite, set:
#   DATABASE_URL=sqlite+pysqlite:///./reporthub.db
alembic upgrade head    # or rely on auto-create on startup
uvicorn app.main:app --reload
```

## Tests

```bash
source .venv/bin/activate
pytest -v
```

Tests use an isolated SQLite DB and a temporary storage directory.

## Configuration

All settings come from environment variables (or `.env`):

| Key                  | Default                                           | Notes                                |
| -------------------- | ------------------------------------------------- | ------------------------------------ |
| `DATABASE_URL`       | `sqlite+pysqlite:///./reporthub.db`               | SQLAlchemy URL                       |
| `STORAGE_DIR`        | `./storage`                                       | Where uploads are written             |
| `MAX_UPLOAD_MB`      | `50`                                              | Per-file size limit                   |
| `ALLOWED_EXTENSIONS` | `pdf,docx,xlsx,csv,md`                            | Comma-separated, no dots              |
| `CORS_ORIGINS`       | `http://localhost:5173,http://127.0.0.1:5173`     | Comma-separated origins for frontend  |
| `LOG_LEVEL`          | `INFO`                                            |                                      |

## Example upload

```bash
curl -X POST http://localhost:8000/api/reports \
  -F "file=@./report.pdf" \
  -F "title=Q2 Engineering Report" \
  -F "author=Aditya" \
  -F "description=Quarterly engineering review" \
  -F "tags=engineering,quarterly"
```
