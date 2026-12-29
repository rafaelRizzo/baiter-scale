# Um container: o backend serve a API e o site já compilado.
FROM oven/bun:1-alpine AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/bun.lock ./
RUN bun install --frozen-lockfile
COPY frontend .
RUN bun run build

FROM oven/bun:1-alpine
WORKDIR /app/backend
COPY backend/package.json backend/bun.lock ./
RUN bun install --frozen-lockfile --production
COPY backend .
COPY --from=web /app/frontend/dist /app/frontend/dist
RUN mkdir -p data && chown bun data
USER bun
EXPOSE 3333
CMD ["sh", "-c", "bun src/db/migrate.ts && exec bun src/server.ts"]
