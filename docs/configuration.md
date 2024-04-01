# Configuration

Every setting of E-Learn comes from environment variables. The API reads
them from `back-end/.env`, the web app from `front-end/.env` at build time,
and the production stack from `.env.production`. Each folder has an
example file to copy:

| File                                                    | Copy to           | Used by                                                 |
| ------------------------------------------------------- | ----------------- | ------------------------------------------------------- |
| [`back-end/.env.example`](../back-end/.env.example)     | `back-end/.env`   | the API, the worker and the database scripts            |
| [`front-end/.env.example`](../front-end/.env.example)   | `front-end/.env`  | the Vite dev server and `npm run build`                 |
| [`.env.production.example`](../.env.production.example) | `.env.production` | `docker-compose.prod.yml` ([deployment](deployment.md)) |

The API checks its variables once, in
[`back-end/config/index.js`](../back-end/config/index.js); no other file
reads `process.env`. When a **required** one is empty it exits with a
message naming it.

## API

### Server

| Variable       | Required | Default                    | Description                                                                                                                                        |
| -------------- | -------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`     | no       | `development`              | `development`, `production` or `test`. Development adds the stack trace to error responses; production sends the session cookie over HTTPS only.   |
| `PORT`         | no       | `3000`                     | Port the API listens on.                                                                                                                           |
| `LOG_LEVEL`    | no       | `info` (`silent` in tests) | pino level: `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`.                                                                        |
| `API_URL`      | no       | `http://localhost:$PORT`   | Public URL of the API, used to build the links to uploaded files.                                                                                  |
| `FRONTEND_URL` | no       | `http://localhost:5173`    | Public URL of the web app: links in emails, and the CORS origin when `CORS_ORIGINS` is empty.                                                      |
| `CORS_ORIGINS` | no       | `FRONTEND_URL`             | Comma-separated origins allowed to call the API with cookies.                                                                                      |
| `TRUST_PROXY`  | no       | off                        | Reverse proxies in front of the API, for the client IP of the rate limits: `1` behind nginx, `2` with a load balancer too, or a list of addresses. |
| `STORAGE_DIR`  | no       | `back-end/public`          | Folder of the uploaded files (`uploads/`, `videos/`, `img/`). In production, a persistent volume shared with the worker.                           |

### Database

| Variable              | Required | Default | Description                                                                                                                               |
| --------------------- | -------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `DB_HOST`             | yes      |         | MySQL 8 host.                                                                                                                             |
| `DB_PORT`             | no       | `3306`  | MySQL port.                                                                                                                               |
| `DB_USER`             | yes      |         | MySQL user. It needs the rights to create tables and triggers (see the `--log-bin-trust-function-creators` note in `docker-compose.yml`). |
| `DB_PASSWORD`         | no       | empty   | Password of `DB_USER`.                                                                                                                    |
| `DB_NAME`             | yes      |         | Database name; `npm run db:migrate` creates it when it does not exist.                                                                    |
| `DB_CONNECTION_LIMIT` | no       | `10`    | Connections in the pool.                                                                                                                  |
| `DB_CONNECT_RETRIES`  | no       | `5`     | Attempts to reach MySQL at startup before giving up, for a database container that is still starting.                                     |
| `DB_CONNECT_DELAY_MS` | no       | `2000`  | Wait between those attempts.                                                                                                              |

### Sessions

| Variable         | Required | Default | Description                                                                                                                                                  |
| ---------------- | -------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `JWT_SECRET_KEY` | yes      |         | Signs the session tokens. A long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Changing it signs everybody out. |
| `JWT_EXPIRES_IN` | no       | `7d`    | Lifetime of a session, in the [ms](https://github.com/vercel/ms) format: `15m`, `12h`, `7d`.                                                                 |

### Email

The API sends invitations, address checks, password resets and
notifications through SMTP. In development, the Docker stack's MailHog
(port 1025) catches them all and shows them at http://localhost:8025.

| Variable         | Required   | Default      | Description                                                                          |
| ---------------- | ---------- | ------------ | ------------------------------------------------------------------------------------ |
| `EMAIL_HOST`     | for emails |              | SMTP server. Without it no email can leave, so invitations and password resets fail. |
| `EMAIL_PORT`     | no         | `587`        | SMTP port: `587` (STARTTLS), `465` (TLS) or `1025` for MailHog.                      |
| `EMAIL_USER`     | no         |              | SMTP user, when the server asks for one.                                             |
| `EMAIL_PASSWORD` | no         |              | SMTP password.                                                                       |
| `EMAIL_FROM`     | no         | `EMAIL_USER` | Sender shown to recipients, such as `E-Learn <no-reply@example.com>`.                |
| `APP_NAME`       | no         | `E-Learn`    | Name used in the subjects and bodies of the emails.                                  |
| `EMAIL_LOGO_URL` | no         |              | Absolute URL of a logo for the emails; the app name is shown without it.             |
| `EMAIL_SUPPORT`  | no         |              | Address shown in the email footer for questions.                                     |

### Background jobs

Videos are converted (H.264/AAC MP4, at most 720p, with a thumbnail) and
notification emails sent by jobs. With Redis they go through a queue that
`npm run worker` processes; without it the API runs them itself, one at a
time, which is fine for development only.

| Variable             | Required      | Default | Description                                                                                           |
| -------------------- | ------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `REDIS_URL`          | in production |         | Redis 7 for the job queue, such as `redis://localhost:6379`. The worker refuses to start without it.  |
| `WORKER_CONCURRENCY` | no            | `1`     | Jobs one worker runs at the same time. Video conversion is CPU-heavy: raise it only with spare cores. |

### Seed script and tests

Read by `npm run db:seed` and the integration tests only.

| Variable                                                           | Default                                           | Description                                                                                  |
| ------------------------------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `SEED_ADMIN_EMAIL`                                                 | `admin@elearn.local`                              | Email of the first admin.                                                                    |
| `SEED_ADMIN_NAME`                                                  | `Platform Admin`                                  | Name of the first admin.                                                                     |
| `SEED_ADMIN_PASSWORD`                                              | generated                                         | Password of the first admin; when empty, a random one is printed once.                       |
| `SEED_TEACHER_EMAIL`, `SEED_TEACHER_NAME`, `SEED_TEACHER_PASSWORD` | `teacher@elearn.local`, `Demo Teacher`, generated | The demo teacher (not created with `--admin-only`).                                          |
| `SEED_STUDENT_EMAIL`, `SEED_STUDENT_NAME`, `SEED_STUDENT_PASSWORD` | `student@elearn.local`, `Demo Student`, generated | The demo student (not created with `--admin-only`).                                          |
| `TEST_DB_NAME`                                                     | `elearn_test`                                     | Database the integration tests drop and recreate on every run. Its name must end in `_test`. |

## Web app

Vite reads `front-end/.env` when it starts or builds, and writes the values
into the JavaScript bundle: they are public, so never put a secret there.
Changing one needs a new build.

| Variable       | Required | Default                 | Description                                                                                                                  |
| -------------- | -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL` | no       | `http://localhost:3000` | Base URL of the API, without a trailing slash. Use `/` when the app and the API share an origin, as in the production image. |

## Production stack

`docker-compose.prod.yml` builds the API's settings from these, so the
variables above that it derives (`FRONTEND_URL`, `API_URL`, `DB_HOST`,
`REDIS_URL`, `STORAGE_DIR`, `NODE_ENV`) are not set by hand. The
[deployment guide](deployment.md) walks through the whole setup.

| Variable              | Required | Default  | Description                                                                                                             |
| --------------------- | -------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `PUBLIC_URL`          | yes      |          | Address of the site as typed in the browser, such as `https://learn.example.com`. Becomes `FRONTEND_URL` and `API_URL`. |
| `WEB_PORT`            | no       | `8080`   | Host port of the nginx container; point the TLS proxy at it.                                                            |
| `MYSQL_ROOT_PASSWORD` | yes      |          | Root password of the MySQL container.                                                                                   |
| `DB_NAME`, `DB_USER`  | no       | `elearn` | Database and user created on the first start.                                                                           |
| `DB_PASSWORD`         | yes      |          | Password of that user.                                                                                                  |
| `IMAGE_PREFIX`        | no       | `elearn` | Images are named `<prefix>-api:<tag>` and `<prefix>-web:<tag>`.                                                         |
| `IMAGE_TAG`           | no       | `latest` | Tag of the images built or pulled, such as a release version.                                                           |

`TRUST_PROXY`, `JWT_SECRET_KEY`, `JWT_EXPIRES_IN`, the `EMAIL_*` variables,
`APP_NAME`, `LOG_LEVEL` and `WORKER_CONCURRENCY` mean the same as for the
API, and `EMAIL_HOST` and `EMAIL_FROM` are required there.
