# syntax=docker/dockerfile:1
# Production image: Next.js standalone server (next.config.ts sets output: 'standalone').
# Built and pushed to ghcr.io by .github/workflows/docker-image.yml.

FROM node:22.24.0-alpine AS base

# ---- dependencies ----------------------------------------------------------
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

# ---- build -----------------------------------------------------------------
FROM base AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# No database or secrets are needed at build time; all configuration is read at runtime.
RUN npm run build

# ---- runtime ---------------------------------------------------------------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Bundled template artwork; Payload also stores uploads here (mount a volume on /app/media).
COPY --from=builder --chown=nextjs:nodejs /app/media ./media

USER nextjs
EXPOSE 3000

# Pending database migrations are applied on startup (prodMigrations in payload.config.ts).
CMD ["node", "server.js"]
