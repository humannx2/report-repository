FROM node:20-alpine AS build

WORKDIR /app

# `VITE_*` env vars are inlined at build time, so we pass the API URL here.
# On Railway: set VITE_API_BASE_URL in the frontend service variables.
ARG VITE_API_BASE_URL=http://localhost:8000
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build


FROM node:20-alpine AS runtime

WORKDIR /app

# `serve` is small and handles SPA fallback for client-side routing.
RUN npm install -g serve@14.2.4

COPY --from=build /app/dist ./dist

ENV PORT=4173
EXPOSE 4173

CMD ["sh", "-c", "serve -s dist -l ${PORT}"]
