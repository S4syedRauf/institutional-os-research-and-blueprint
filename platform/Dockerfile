# syntax=docker/dockerfile:1
# institution-os — multi-stage build (T-1.2). Build context: this directory (platform/).
#   docker build --target api -t ios-api .   # compiled NestJS API + migration CLI (no tsx, no devDependencies)
#   docker build --target web -t ios-web .   # static SPA on unprivileged nginx
# Base images are pinned by tag; pin by digest in your registry policy if you need bit-for-bit rebuilds.

FROM node:22-bookworm-slim AS base
ENV CI=true
RUN npm install --global pnpm@11.25.0 && pnpm --version
WORKDIR /repo

# ---- dependencies (cached until a manifest or the lockfile changes) -----------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/db/package.json packages/db/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile

# ---- API: compile with tsc, then deploy only production dependencies ----------------------------
FROM deps AS build-api
COPY tsconfig.base.json ./
COPY packages/db packages/db
COPY apps/api apps/api
RUN pnpm --filter @ios/db build && pnpm --filter @ios/api build
# `--legacy`: pnpm >= 10 refuses a plain deploy unless inject-workspace-packages is on. In the repo @ios/db's
# `main` is src/index.ts (tests and tsx use the source); in the image it must be the compiled dist/index.js.
RUN pnpm --filter @ios/api --prod deploy --legacy /out \
 && node -e "const fs=require('fs');const f='/out/node_modules/@ios/db/package.json';const p=JSON.parse(fs.readFileSync(f,'utf8'));p.main='dist/index.js';p.types='dist/index.d.ts';fs.unlinkSync(f);fs.writeFileSync(f,JSON.stringify(p,null,2))" \
 && test -f /out/node_modules/@ios/db/dist/index.js && test -f /out/dist/main.js

# ---- web: Vite build (VITE_* are baked in at build time; they are public by nature) -------------
FROM deps AS build-web
ARG VITE_API_URL=""
ARG VITE_OIDC_AUTHORITY=""
ARG VITE_OIDC_CLIENT_ID=""
ENV VITE_API_URL=$VITE_API_URL VITE_OIDC_AUTHORITY=$VITE_OIDC_AUTHORITY VITE_OIDC_CLIENT_ID=$VITE_OIDC_CLIENT_ID
COPY tsconfig.base.json ./
COPY apps/web apps/web
RUN pnpm --filter @ios/web build

# ---- runtime: API ---------------------------------------------------------------------------------
FROM node:22-bookworm-slim AS api
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 MIGRATIONS_DIR=/app/db/migrations
WORKDIR /app
COPY --from=build-api /out/package.json ./package.json
COPY --from=build-api /out/node_modules ./node_modules
COPY --from=build-api /out/dist ./dist
COPY db/migrations ./db/migrations
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=6 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
# Run migrations with the same image:  node node_modules/@ios/db/dist/migrate-cli.js
CMD ["node", "dist/main.js"]

# ---- runtime: web ---------------------------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:1.27-alpine AS web
# CSP_CONNECT_SRC: the origins the SPA may call (the API and the IdP). The image's entrypoint substitutes it.
ENV CSP_CONNECT_SRC="'self'"
COPY ops/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build-web /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
