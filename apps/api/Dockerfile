# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS workspace
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /workspace
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY apps/api/package.json ./apps/api/package.json
FROM workspace AS build
RUN --mount=type=cache,id=linooks-pnpm-9,target=/pnpm/store,sharing=locked \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --frozen-lockfile --filter @linooks/api...

COPY packages/contracts/tsconfig.json ./packages/contracts/tsconfig.json
COPY packages/contracts/src ./packages/contracts/src
COPY apps/api/nest-cli.json apps/api/tsconfig.json apps/api/tsconfig.build.json apps/api/webpack.config.cjs ./apps/api/
COPY apps/api/src ./apps/api/src
COPY apps/api/drizzle ./apps/api/drizzle
COPY apps/api/scripts/container-start.cjs ./apps/api/scripts/container-start.cjs
RUN pnpm --filter @linooks/contracts build && pnpm --filter @linooks/api build

FROM workspace AS production-dependencies
RUN --mount=type=cache,id=linooks-pnpm-9,target=/pnpm/store,sharing=locked \
    pnpm config set store-dir /pnpm/store && \
    pnpm install --prod --frozen-lockfile --filter @linooks/api...

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3001 MEDIA_DIRECTORY=/app/apps/api/.runtime/media
WORKDIR /app/apps/api
# Preserve pnpm's workspace-relative symlinks while copying only production modules.
COPY --from=production-dependencies --chown=node:node /workspace/node_modules /app/node_modules
COPY --from=production-dependencies --chown=node:node /workspace/apps/api/node_modules ./node_modules
COPY --from=production-dependencies --chown=node:node /workspace/packages/contracts/node_modules /app/packages/contracts/node_modules
COPY --from=build --chown=node:node /workspace/packages/contracts/package.json /app/packages/contracts/package.json
COPY --from=build --chown=node:node /workspace/packages/contracts/dist /app/packages/contracts/dist
COPY --from=build --chown=node:node /workspace/apps/api/package.json ./package.json
COPY --from=build --chown=node:node /workspace/apps/api/dist ./dist
COPY --from=build --chown=node:node /workspace/apps/api/drizzle ./drizzle
COPY --from=build --chown=node:node /workspace/apps/api/scripts/container-start.cjs ./scripts/container-start.cjs
RUN mkdir -p /app/apps/api/.runtime/media && chown -R node:node /app/apps/api/.runtime
USER node
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=5s --start-period=40s --retries=6 \
    CMD node -e "fetch('http://127.0.0.1:3001/api/v1/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "scripts/container-start.cjs"]
