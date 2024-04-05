# E-Learn API

The Express 4 API of E-Learn: accounts and sessions, classes, cohorts and
modules, course content, quizzes, assignments, notifications and the audit
log, over MySQL 8. The React app in [`../front-end`](../front-end/README.md)
is its only client.

## Prerequisites

- Node.js 20 (the version is pinned in [`../.nvmrc`](../.nvmrc): `nvm use`).
- MySQL 8, or Docker to run it with `docker compose up` from the root.
- An SMTP server for the emails. In development the Docker stack starts
  MailHog, which catches every message at http://localhost:8025.
- FFmpeg is not needed: `ffmpeg-static` ships a build for the video jobs.
- Redis 7 is optional: without it the API processes videos itself.


## Installation

The repository is an npm workspace: install every app at once, from the
root, with the single `package-lock.json`:

```bash
git clone https://github.com/ibrahimn9/E-Learn-Platform.git
cd E-Learn-Platform
npm ci
```

To add a dependency to the API, run
`npm install --save-exact <name> -w back-end` from the root.

## Configuration

The API reads its settings from `back-end/.env`. Start from the example,
which explains every variable:

```bash
cp .env.example .env
```

The defaults match the Docker stack of the root `docker-compose.yml`
(MySQL on 3306, MailHog on 1025). Only `DB_HOST`, `DB_USER`, `DB_NAME` and
`JWT_SECRET_KEY` are required: the server checks its configuration when it
starts (`config/index.js`) and exits, naming the missing ones, when any is
empty. In production, `JWT_SECRET_KEY` must be a long random
string; see [`../.env.production.example`](../.env.production.example).
Every variable, with its default, is listed in the
[configuration reference](../docs/configuration.md).

## Database

The schema is built by numbered SQL migrations in `db/migrations/`. The
runner creates the database when it does not exist, applies the pending
files in order and records each one in `schema_migrations`:

```bash
npm run db:migrate          # apply the pending migrations
npm run db:status           # list the applied and pending ones
npm run db:seed             # demo accounts, a class, a cohort and a module
npm run db:seed -- --admin-only   # production: the first admin, nothing else
```

The seed can run again safely: it reuses the rows it finds. Passwords left
empty in `SEED_*_PASSWORD` are generated and printed once.

To change the schema, add the next file, such as `020_short_name.sql`,
and never edit one that was already applied somewhere: a migration runs
once per database.

## Running

```bash
npm run dev       # http://localhost:3000, restarts on each save (nodemon)
npm start         # the same without restarts, as in production
npm run worker    # video and email jobs, when REDIS_URL is set
```

`GET /api/v1/health` answers once the API is up and the database reachable.
From the root, `npm run dev` starts the API and the web app together.

## API reference

The running API documents itself: open <http://localhost:3000/api/docs> to
browse every endpoint and try it with your session, or fetch the OpenAPI 3
document from `/api/docs.json` (for Postman or a client generator). The
document is built from the `@openapi` comments of `routes/`: update them with
the route, and `npm run test:unit` fails when a route has none.

## Tests

```bash
npm run test:unit          # pure functions, no database
npm run test:integration   # the HTTP API against a MySQL database (TEST_DB_NAME, recreated on each run)
npm test                   # both
npm run test:coverage      # both, with a report in coverage/ (run in CI)
```

Coverage is counted over every source file, tested or not. CI fails when it falls under the thresholds of `package.json` (`jest.coverageThreshold`: lines 65%, branches 38%); raise them as tests are added. The browser journeys are in [`../e2e`](../e2e/README.md).

## Project structure

A request goes through these layers, each with one job:

| Layer | Folder | Does |
|-------|--------|------|
| Routes | `routes/` | URL, HTTP method, and which middlewares run |
| Middlewares | `middlewares/` | Session (`auth.js`), module access (`access.js`), uploads, rate limits |
| Validators | `validators/` | Shape of params, query and body (express-validator) |
| Controllers | `controllers/` | Read the request, call a service, write the response. No SQL, no rules |
| Services | `services/` | Business rules and authorization. Throw `ApiError`, know nothing about HTTP |
| Models | `models/` | SQL only (the repository layer). Rows come back in camelCase |

Background jobs (video processing, notification emails) live in `jobs/`, shared helpers in `utils/`.
ESLint fails if a controller, route, middleware or service imports the database
directly, or if a service imports Express.

## Issues and Feedback

Found a bug or have an idea? [Open an issue](https://github.com/ibrahimn9/E-Learn-Platform/issues). Security problems go through the private process of [`SECURITY.md`](../SECURITY.md) instead.

## License

MIT, see [`LICENSE`](../LICENSE).