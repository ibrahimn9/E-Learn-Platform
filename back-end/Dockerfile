# syntax=docker/dockerfile:1
#
# E-Learn API image. Build it from the repository root, where the one
# lockfile of the npm workspaces lives:
#
#   docker build -f back-end/Dockerfile -t elearn-api .
#
# The same image runs the API (default), the migrations
# (`npm run db:migrate`) and the video worker (`npm run worker`).

ARG NODE_IMAGE=node:20.10.0-alpine3.18

# --- dependencies: production packages of the back-end workspace only -------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
# bcrypt falls back to a source build when no prebuilt binary matches
RUN apk add --no-cache --virtual .build python3 make g++
COPY package.json package-lock.json ./
COPY back-end/package.json back-end/
COPY front-end/package.json front-end/
COPY e2e/package.json e2e/
ENV HUSKY=0
RUN npm ci --workspace back-end --omit=dev --no-audit --no-fund \
	&& npm cache clean --force

# --- runtime ----------------------------------------------------------------
FROM ${NODE_IMAGE}
ENV NODE_ENV=production \
	PORT=3000 \
	STORAGE_DIR=/data
WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node back-end ./back-end
# uploads, videos, thumbnails and avatars go to a volume that outlives the container
RUN mkdir -p /data/uploads /data/videos /data/img /data/avatars && chown -R node:node /data
VOLUME ["/data"]

USER node
WORKDIR /app/back-end
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
	CMD wget -qO- "http://127.0.0.1:${PORT}/api/v1/health" > /dev/null || exit 1
# run node directly (not through npm) so it receives SIGTERM and shuts down cleanly
CMD ["node", "index.js"]
