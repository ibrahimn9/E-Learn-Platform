# Deploying E-Learn

This guide puts E-Learn on a single Linux server with Docker. The same images
work on any container platform (a managed Kubernetes, ECS, Fly, Render...):
the [stack file](../docker-compose.prod.yml) shows which containers to run and
how they connect.

## What runs

```
browser ── HTTPS ──> TLS proxy ──> web (nginx :80) ──> api (:3000) ──> mysql
                    (yours)          │ React build        │             redis <── worker
                                     │                    └── storage volume ──┘
                                     └─ /api /uploads /videos /img /avatars forwarded to api
```

| Service   | Image                     | Role                                                                  |
| --------- | ------------------------- | --------------------------------------------------------------------- |
| `web`     | `front-end/Dockerfile`    | nginx serving the production build, forwarding API and file requests |
| `api`     | `back-end/Dockerfile`     | Express API, as an unprivileged user                                  |
| `worker`  | `back-end/Dockerfile`     | transcodes uploaded videos and sends notification emails (Redis jobs) |
| `migrate` | `back-end/Dockerfile`     | applies pending migrations, then exits; `api` starts after it         |
| `mysql`   | `mysql:8.0`               | database (`mysql-data` volume)                                        |
| `redis`   | `redis:7.2-alpine`        | job queue (`redis-data` volume)                                       |

The browser only ever talks to `web`: the app, the API and the files share one
origin, so there is no CORS to configure and the session cookie is first-party.

## Requirements

- Docker Engine 24 or later with the Compose plugin.
- 2 GB of RAM (video transcoding is the heaviest job), disk for the uploads.
- A domain name pointing at the server, and an SMTP account to send
  invitations and password resets.

## First install

```bash
git clone <repository-url> elearn && cd elearn
cp .env.production.example .env.production
```

Fill in `.env.production`. Every variable is described in the file; the ones
that must be set are:

| Variable              | Value                                                        |
| --------------------- | ------------------------------------------------------------ |
| `PUBLIC_URL`          | address users type, e.g. `https://learn.example.com`         |
| `MYSQL_ROOT_PASSWORD` | random secret                                                |
| `DB_PASSWORD`         | random secret                                                |
| `JWT_SECRET_KEY`      | random secret, at least 32 characters                        |
| `EMAIL_HOST`          | SMTP server, with `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD` |
| `EMAIL_FROM`          | sender, e.g. `E-Learn <no-reply@example.com>`                |

Generate the secrets with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
# or: openssl rand -hex 48
```

Build and start everything:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

The `migrate` container creates the schema on the first start. Then create
the first administrator; their password is printed once, so store it:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production \
  run --rm api node scripts/seed.js --admin-only
```

Set `SEED_ADMIN_EMAIL` (and `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NAME`) with
`-e` to choose them instead of the defaults. The administrator then creates
classes, cohorts, modules and teachers, and imports students, from the app.
Do not run the seed script without `--admin-only` in production: it also
creates a demo teacher, student and module.

The site now answers on `http://<server>:8080` (`WEB_PORT`).

## HTTPS

The `web` container speaks plain HTTP. Put a TLS-terminating proxy in front of
it and keep port 8080 closed to the outside. With [Caddy](https://caddyserver.com),
which gets and renews certificates by itself, the whole configuration is:

```
learn.example.com {
	reverse_proxy 127.0.0.1:8080
}
```

With nginx and certbot, forward to `http://127.0.0.1:8080` and set
`X-Forwarded-For` and `X-Forwarded-Proto`. A proxy in front of `web` adds one
hop: set `TRUST_PROXY=2` so the API sees the visitor's address (rate limits
are counted per address). Also raise the proxy's upload limit to at least
520 MB, the size of the largest video plus the form.

Session cookies are marked `Secure` in production, so the site must be served
over HTTPS; browsers only make an exception for `http://localhost`.

## Updating

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Migrations run before the new API starts. They are written to be applied in
place, but take a backup first (below) when a release adds any.

To build the images once and deploy them elsewhere, set `IMAGE_PREFIX` to
your registry (e.g. `registry.example.com/elearn`) and `IMAGE_TAG` to the
release, then `docker compose ... build` and `docker compose ... push`; on the
servers, `docker compose ... pull` replaces `--build`.

## Data and backups

Everything that must survive lives in three volumes:

| Volume       | Content                                   | Back up with                            |
| ------------ | ----------------------------------------- | --------------------------------------- |
| `mysql-data` | the database                              | `mysqldump` (below)                     |
| `storage`    | documents, submissions, videos, thumbnails, avatars | a copy of the volume          |
| `redis-data` | pending jobs: videos, emails (can be lost)| not needed                              |

```bash
# database
docker compose -f docker-compose.prod.yml --env-file .env.production exec -T mysql \
  sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers "$MYSQL_DATABASE"' \
  | gzip > elearn-$(date +%F).sql.gz

# uploaded files
docker run --rm -v elearn_storage:/data:ro -v "$PWD":/backup alpine \
  tar czf /backup/elearn-files-$(date +%F).tar.gz -C /data .
```

(Compose names volumes `<project>_<volume>`; the project is the folder name
unless `-p` is given. `docker volume ls` shows them.)

Restore the database with
`gunzip -c backup.sql.gz | docker compose ... exec -T mysql sh -c 'exec mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'`,
and the files by extracting the archive into the `storage` volume.

The files can also live on network storage (NFS, an EFS or Azure Files
share): mount it on the host and replace the `storage` volume with that path
in both `api` and `worker`. Both must see the same files, as the worker
writes the transcoded videos the API then serves.

## Operations

- **Health**: `GET /api/v1/health` answers `200 {"status":"ok","database":"up"}`,
  or `503` when the database is unreachable. The `api` image's Docker health
  check uses it, and `web` waits for it. nginx itself answers `GET /healthz`,
  and the worker refreshes a heartbeat file its health check reads, so
  `docker compose ... up -d --wait` returns once everything is ready.
- **Logs**: the API and the worker write one JSON line per event to stdout
  (`docker compose ... logs -f api worker`); every request line carries an
  `X-Request-Id`, which is also returned to the browser. Set `LOG_LEVEL` to
  `debug` to see more.
- **Scaling**: run more `worker` replicas, or raise `WORKER_CONCURRENCY`, when
  videos wait too long. More `api` replicas need the `storage` volume on
  shared storage and a load balancer in front of them.
- **Shutdown**: the API stops accepting connections on `SIGTERM` and lets
  running requests finish (10 s). A video whose transcoding was cut short
  is queued again when the API next starts.

## Without Docker

The API is a plain Node.js 20 application and the front-end a static build:

1. `npm ci --workspace back-end --omit=dev`, then with the variables of
   [back-end/.env.example](../back-end/.env.example) set (`NODE_ENV=production`,
   `STORAGE_DIR` on persistent disk, `TRUST_PROXY=1` behind a proxy):
   `npm run db:migrate -w back-end` and keep `node back-end/index.js` running
   with systemd or pm2, plus `node back-end/worker.js` when `REDIS_URL` is set.
2. `VITE_API_URL=/ npm run build -w front-end` and serve `front-end/dist`
   with any web server, sending unknown paths to `index.html` and
   `/api`, `/uploads`, `/videos` and `/img` to the API, as
   [front-end/nginx/default.conf.template](../front-end/nginx/default.conf.template)
   does.
