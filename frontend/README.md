# Report Hub — Frontend

React + Vite + TypeScript + Tailwind + TanStack Query frontend for the Report Hub API.

## Setup

```bash
cd frontend
cp .env.example .env   # adjust VITE_API_BASE_URL if your backend isn't on :8000
npm install
npm run dev
```

Then open http://localhost:5173.

The dev server expects the backend to be running at the URL in `VITE_API_BASE_URL`
(default `http://localhost:8000`). CORS is preconfigured on the backend for
`http://localhost:5173`.

## Scripts

- `npm run dev` - start Vite dev server with HMR
- `npm run build` - typecheck and produce a production build in `dist/`
- `npm run preview` - serve the production build locally
- `npm run lint` - run TypeScript in noEmit mode (typecheck only)

## Pages

- `/` - report list with debounced search, tag filter sidebar, pagination
- `/upload` - drag-and-drop upload form with progress
- `/reports/:id` - report detail with download + delete

## Theming

Light / dark mode toggle is in the top right; preference is persisted in
`localStorage` and falls back to the OS preference.
