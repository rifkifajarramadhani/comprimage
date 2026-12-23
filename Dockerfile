# syntax=docker/dockerfile:1

# --- dependencies: install once, shared by dev + build stages ---
FROM oven/bun:1.5.0 AS dependencies
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# --- development: hot-reloading Vite dev server (docker compose --profile dev) ---
FROM dependencies AS development
COPY . .
EXPOSE 3000
# `dev` script pins --port 3000; --host 0.0.0.0 exposes it outside the container.
CMD ["bun", "run", "dev", "--host", "0.0.0.0"]

# --- build: compile the static SPA with Bun (-> .output/public) ---
FROM dependencies AS build
COPY . .
# vite build + SEO verification. Nitro's static preset emits everything under
# .output/public — there is no server bundle to run.
RUN bun run build

# --- production: serve the static output with unprivileged nginx (UID 101) ---
FROM nginx/nginx-unprivileged:1.30.9-alpine AS production
# Pick up Alpine security fixes released after the base image was published. CI
# rebuilds this stage without cache so the upgrade never goes stale.
USER root
RUN apk upgrade --no-cache
USER 101
COPY --from=build /app/.output/public /usr/share/nginx/html
COPY --from=build /app/.output/nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY docker/nginx/comprimage.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
# nginx-unprivileged's default CMD runs nginx in the foreground as UID 101.
