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

# su-exec lets the entrypoint drop from root to the nextjs user.
RUN apk add --no-cache su-exec \
 && addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Bundled template artwork. The entrypoint copies it into /app/media on every
# start; /app/media also holds uploads (mount a volume there).
COPY --from=builder --chown=nextjs:nodejs /app/media ./media-bundled
COPY docker/entrypoint.sh /app/docker-entrypoint.sh
RUN chmod 755 /app/docker-entrypoint.sh \
 && mkdir -p /app/media \
 && chown nextjs:nodejs /app/media

EXPOSE 3000

# The entrypoint starts as root to prepare /app/media (sync the artwork, fix the
# ownership of volumes written by earlier root containers), then runs CMD as the
# unprivileged nextjs user. Pending database migrations are applied on startup
# (prodMigrations in payload.config.ts).
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "server.js"]
