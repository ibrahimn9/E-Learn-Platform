# syntax=docker/dockerfile:1
#
# E-Learn web image: the production build of the React app, served by nginx,
# which also forwards the API and the uploaded files to the API container.
# Build it from the repository root:
#
#   docker build -f front-end/Dockerfile -t elearn-web .
#
# The browser then talks to one origin only (no CORS, same-site cookies).
# To serve the app and the API from different origins instead, build with
# --build-arg VITE_API_URL=https://api.example.com.

ARG NODE_IMAGE=node:20.10.0-alpine3.18
ARG NGINX_IMAGE=nginx:1.25.3-alpine

# --- build ------------------------------------------------------------------
FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY back-end/package.json back-end/
COPY front-end/package.json front-end/
COPY e2e/package.json e2e/
ENV HUSKY=0
RUN npm ci --workspace front-end --no-audit --no-fund
COPY front-end ./front-end
# "/" means "same origin as the page": requests go to /api/v1 on this server
ARG VITE_API_URL=/
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build --workspace front-end

# --- runtime ----------------------------------------------------------------
FROM ${NGINX_IMAGE}
# address of the API as seen from this container
ENV API_UPSTREAM=http://api:3000 \
	CLIENT_MAX_BODY_SIZE=520m
# the official image renders /etc/nginx/templates/*.template with envsubst
COPY front-end/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/front-end/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --retries=3 \
	CMD wget -qO- http://127.0.0.1/healthz > /dev/null || exit 1
