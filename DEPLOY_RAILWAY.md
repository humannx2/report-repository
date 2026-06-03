# Deploying Report Hub to Railway

Report Hub is a monorepo with two deployable services and one managed Postgres
database. On Railway you'll create:

1. **Postgres** plugin (managed database)
2. **backend** service (FastAPI + Dockerfile in `backend/`)
3. **frontend** service (Vite static build + Dockerfile in `frontend/`)
4. A **Volume** attached to the backend for uploaded files

```
                +-----------+        +------------+        +-----------+
   user --->    | frontend  | -----> |  backend   | -----> | Postgres  |
                | (Vite SPA)|  HTTPS | (FastAPI)  |  SQL   | (managed) |
                +-----------+        +------------+        +-----------+
                                          |
                                          v
                                   Volume: /app/storage
```

## 0. Prerequisites

- Push this repo to GitHub (Railway deploys from a repo).
- Have a Railway account: https://railway.app

## 1. Create the project + Postgres

1. New project --> "Deploy from GitHub repo" --> pick this repo.
2. Add a database: **+ New --> Database --> Postgres**.
   Railway will set `DATABASE_URL` on any service you reference it from.

## 2. Backend service

1. **+ New --> GitHub Repo --> this repo**.
2. Open the service settings and set:
   - **Root directory**: `report-repository/backend`
   - **Builder**: Dockerfile (auto-detected via `railway.json`)
3. **Variables tab** — add:

   | Variable             | Value                                                              |
   | -------------------- | ------------------------------------------------------------------ |
   | `DATABASE_URL`       | `${{Postgres.DATABASE_URL}}` (Railway reference)                   |
   | `STORAGE_DIR`        | `/app/storage`                                                     |
   | `MAX_UPLOAD_MB`      | `50`                                                               |
   | `ALLOWED_EXTENSIONS` | `pdf,docx,xlsx,csv,md`                                             |
   | `CORS_ORIGINS`       | `https://<your-frontend-domain>.up.railway.app`                    |
   | `LOG_LEVEL`          | `INFO`                                                             |

   The `DATABASE_URL` reference syntax (`${{Postgres.DATABASE_URL}}`) is
   Railway-native and stays in sync automatically.

   The backend automatically rewrites `postgres://` / `postgresql://` to the
   `postgresql+psycopg://` scheme that SQLAlchemy 2 + psycopg3 expect, so the
   raw Railway URL works as-is.

4. **Volumes tab** — add a volume:
   - Mount path: `/app/storage`
   - Size: 1 GB (resize later if needed)

   Without a volume, uploaded files vanish on every deploy/restart.

5. **Networking tab** — generate a public domain (e.g.
   `reporthub-backend.up.railway.app`).

6. On the first deploy, the entrypoint runs `alembic upgrade head` and starts
   uvicorn on `$PORT`. Confirm by visiting
   `https://<backend-domain>/api/health` -> `{"status":"ok",...}`.

## 3. Frontend service

1. **+ New --> GitHub Repo --> same repo**.
2. Service settings:
   - **Root directory**: `report-repository/frontend`
   - **Builder**: Dockerfile
3. **Variables tab** — only one required:

   | Variable              | Value                                              |
   | --------------------- | -------------------------------------------------- |
   | `VITE_API_BASE_URL`   | `https://<your-backend-domain>.up.railway.app`     |

   This is **baked into the bundle at build time**, so changing it requires
   a redeploy.

4. **Settings --> Build --> Build Args** — also add `VITE_API_BASE_URL` with
   the same value so the Docker `ARG` gets it during `npm run build`.
5. **Networking tab** — generate a public domain.
6. Go back to the **backend** service and update `CORS_ORIGINS` to include the
   frontend's public domain (and the custom domain if you add one later).
   Redeploy the backend.

## 4. Verify

- Backend: `https://<backend-domain>/api/health` returns ok
- Frontend: open the frontend domain, upload a report, confirm it appears in
  the list, download it, delete it.
- Postgres: in Railway's Postgres plugin, "Data" tab should show the `reports`,
  `tags`, `report_tags` tables populated.

## 5. Custom domains (optional)

Both services support custom domains under the Networking tab. After adding
a custom domain to the frontend, remember to add it to backend `CORS_ORIGINS`.

## 6. Migrations

Migrations run automatically on every backend start (`alembic upgrade head` in
the entrypoint). To add a new migration locally:

```bash
cd report-repository/backend
source .venv/bin/activate
DATABASE_URL='postgresql+psycopg://...local-dev-db...' \
  alembic revision --autogenerate -m "describe change"
```

Commit the new file under `alembic/versions/` — Railway applies it on next deploy.

## 7. Notes & limits

- **Single instance for uploads**: because uploads land on a local Railway
  volume, scale this service to **1 replica only**. For horizontal scale,
  swap `storage.py` to write to S3 / R2 (the API is already structured for
  this — only `save_upload` / `stream_file` / `delete_file` need to change).
- **Upload size**: Railway has a request body limit (~ a few hundred MB).
  Keep `MAX_UPLOAD_MB` well below that.
- **Logs**: `railway logs --service backend` or use the dashboard.

## 8. Local equivalent

```bash
cd report-repository/backend
docker compose up --build
```

This reproduces the Railway setup (Postgres + API + storage volume) on your
laptop.
