# E-Learn

The learning platform of ESI Sidi Bel Abbès: teachers publish their courses,
videos, quizzes and assignments once, students follow every module of their
group, and administrators run the classes and accounts.

[![CI](https://github.com/ibrahimn9/E-Learn-Platform/actions/workflows/ci.yml/badge.svg)](https://github.com/ibrahimn9/E-Learn-Platform/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 20](https://img.shields.io/badge/node-20-339933.svg?logo=node.js&logoColor=white)](.nvmrc)
[![MySQL 8](https://img.shields.io/badge/mysql-8.0-4479A1.svg?logo=mysql&logoColor=white)](docker-compose.yml)

![The landing page of E-Learn](docs/images/readme/landing.png)

## Screenshots

| Teacher dashboard, dark theme                                       | Timed quiz of a student                                       |
| ------------------------------------------------------------------- | ------------------------------------------------------------- |
| ![Teacher dashboard](docs/images/readme/teacher-dashboard-dark.png) | ![A quiz in progress](docs/images/guide/student-quiz.png)     |
| **Chapters and documents of a module, in Arabic**                   | **Search across modules and documents**                       |
| ![Module page in Arabic](docs/images/readme/student-module-ar.png)  | ![Search results](docs/images/readme/student-search-dark.png) |

More screens, with what each one does, are in the guides for
[students](docs/guides/student.md), [teachers](docs/guides/teacher.md) and
[administrators](docs/guides/admin.md).

## Contents

- [About](#about)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Quick start with Docker](#quick-start-with-docker)
- [Manual setup](#manual-setup)
- [Configuration](#configuration)
- [Available scripts](#available-scripts)
- [API](#api)
- [Database](#database)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security](#security)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Authors](#authors)
- [License](#license)

## About

E-Learn started in 2024 as a student project at the Ecole Supérieure en
Informatique of Sidi Bel Abbès, to keep the courses of a class in one place
instead of scattered across emails and shared drives. Every account belongs to
one of three roles.

**Administrators**

- Classes and their specialties, cohorts (the groups of a class) and modules.
- Teacher and student accounts, one by one or imported from a CSV file; each
  person gets an email to choose a password.
- A dashboard of the platform and an activity log of every account change.

**Teachers**

- Chapters with lecture, tutorial and lab documents, MOOC videos (converted to
  MP4 in the background) and external resources.
- Timed quizzes with single choice, multiple choice, true or false and short
  answer questions, shuffled per student, with the results of the class.
- Assignments with a deadline, the work handed in, grades and written feedback,
  and a gradebook per module exported as CSV.
- A dashboard of the work handed in, the quiz averages and the next deadlines.

**Students**

- The modules of their group, their documents and videos, with progress kept
  as they finish them.
- Quizzes with a countdown and the score at once, and their answers to review
  after the deadline.
- Assignments to hand in, then their grade and the teacher's feedback, and the
  history of everything they did.
- Notifications of new quizzes, assignments and grades, in the app and by email.

Everyone gets search, a profile with an avatar, a dark theme and the interface
in English, French or Arabic (right to left).

## Tech stack

| Layer     | Technologies                                                                                                    |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| Front-end | React 18, Vite 5, React Router 6, Tailwind CSS 3, TanStack Query 5, React Hook Form with Zod, i18next, Chart.js |
| Back-end  | Node.js 20, Express 4, mysql2, JSON Web Tokens in an httpOnly cookie, bcrypt, express-validator, helmet, pino   |
| Files     | Multer for uploads, FFmpeg (bundled by `ffmpeg-static`) for video conversion and thumbnails                     |
| Jobs      | BullMQ on Redis 7 for video processing and notification emails                                                  |
| Email     | Nodemailer with EJS templates, MailHog in development                                                           |
| Data      | MySQL 8 with versioned SQL migrations                                                                           |
| API docs  | OpenAPI 3 from swagger-jsdoc, served by Swagger UI                                                              |
| Quality   | Jest and Supertest, Vitest and Testing Library, Playwright, ESLint, Prettier, TypeScript checks on JavaScript   |
| Delivery  | Docker, nginx, Docker Compose, GitHub Actions                                                                   |

## Architecture

The browser talks to the React app, which calls the REST API under `/api/v1`.
The API keeps its data in MySQL and its files on disk, and hands slow work
(video conversion, emails) to a worker through Redis. The
[architecture document](docs/architecture.md) draws the system, the request
pipeline, the database and the main flows.

```text
back-end/
├── app.js, index.js   Express app and its HTTP server
├── worker.js          background worker for the Redis jobs
├── config/            environment, database pool, OpenAPI definition
├── routes/            URL → middlewares → controller, with the OpenAPI of each route
├── middlewares/       authentication, roles, CSRF, rate limits, uploads, errors
├── validators/        express-validator rules of each request
├── controllers/       read the request, call a service, send the response
├── services/          business rules, shared by controllers and jobs
├── models/            the SQL queries, the only code that touches the database
├── jobs/              video processing and notification email jobs
├── utils/             errors, tokens, mail, files, CSV, pagination helpers
├── views/emails/      EJS templates of the emails
├── db/migrations/     numbered SQL migrations
├── scripts/           migrate and seed commands
├── samples/           CSV files to try the imports
└── tests/             unit and integration tests

front-end/src/
├── main.jsx, App.jsx  entry point and routes
├── areas/             the admin, teacher and student areas with their menus
├── pages/             one component per screen
├── components/        shared UI: tables, modals, layout, quiz, uploads
├── forms/             Zod schemas of the forms
├── queries/           TanStack Query client, keys and hooks
├── services/          API calls, one module per resource
├── context/, hooks/   session state and reusable hooks
├── i18n/              French and Arabic catalogues (English is the key)
├── constants/, utils/ shared values and formatting helpers
└── test/              test setup and helpers
```

## Prerequisites

- **Node.js 20** and npm 10 (`nvm use` reads [`.nvmrc`](.nvmrc)).
- **MySQL 8**, or Docker to run it for you.
- **An SMTP server** for invitations and password resets: MailHog from the
  compose file in development, any SMTP account in production.
- **Redis 7** only for the background jobs (required in production).
- FFmpeg needs no install: `ffmpeg-static` ships the binary.

## Quick start with Docker

```bash
git clone https://github.com/ibrahimn9/E-Learn-Platform.git
cd E-Learn-Platform
docker compose up
```

The API applies the migrations and seeds demo data on start.

| Service  | URL                              |
| -------- | -------------------------------- |
| Web app  | <http://localhost:5173>          |
| API      | <http://localhost:3000/api/v1>   |
| API docs | <http://localhost:3000/api/docs> |
| MailHog  | <http://localhost:8025>          |

| Role    | Email                  | Password       |
| ------- | ---------------------- | -------------- |
| Admin   | `admin@elearn.local`   | `Admin12345`   |
| Teacher | `teacher@elearn.local` | `Teacher12345` |
| Student | `student@elearn.local` | `Student12345` |

`REDIS_URL=redis://redis:6379 docker compose --profile queue up` also starts
Redis and the worker, to convert uploaded videos as production does.

## Manual setup

With Node 20 and a MySQL 8 server running:

```bash
git clone https://github.com/ibrahimn9/E-Learn-Platform.git
cd E-Learn-Platform
npm ci                                    # installs every app (npm workspaces)
cp back-end/.env.example back-end/.env    # set DB_*, JWT_SECRET_KEY and EMAIL_*
cp front-end/.env.example front-end/.env
npm run db:migrate                        # creates the database and its tables
npm run db:seed                           # an admin, a demo teacher and student
npm run dev                               # API on :3000 and web app on :5173
```

Open <http://localhost:5173>. Without `SEED_*_PASSWORD` in `back-end/.env`,
the seed prints the generated passwords once.

## Configuration

Each app reads a `.env` file; the examples list every variable. The ones to
set first:

| Variable                        | Description                                             |
| ------------------------------- | ------------------------------------------------------- |
| `DB_HOST`, `DB_USER`, `DB_NAME` | The MySQL server, user and database                     |
| `JWT_SECRET_KEY`                | A long random string that signs the sessions            |
| `EMAIL_HOST`                    | SMTP server for invitations and resets                  |
| `REDIS_URL`                     | Redis for the job queue, in production                  |
| `VITE_API_URL` (front-end)      | Base URL of the API, `http://localhost:3000` by default |

The [configuration reference](docs/configuration.md) describes every variable
of both apps and of the production stack, with its default.

## Available scripts

From the repository root:

| Command                  | What it does                                               |
| ------------------------ | ---------------------------------------------------------- |
| `npm run dev`            | API and web app together, reloading on change              |
| `npm run db:migrate`     | Applies the pending migrations                             |
| `npm run db:seed`        | Creates the first admin and the demo accounts              |
| `npm test`               | Every unit and integration test                            |
| `npm run test:coverage`  | The tests with coverage reports                            |
| `npm run test:e2e`       | The Playwright journeys                                    |
| `npm run lint`           | ESLint on both apps                                        |
| `npm run typecheck`      | TypeScript checks of the JavaScript of both apps           |
| `npm run build`          | Production build of the web app                            |
| `npm run check`          | Lint, format, types, tests and build: what CI runs         |
| `npm run release -- <v>` | Sets every package version and dates the changelog section |

In `back-end/`: `npm start`, `npm run worker`, `npm run db:status`,
`npm run test:unit` and `npm run test:integration`. In `front-end/`:
`npm run preview`, `npm run test:watch` and `npm run format`.

## API

The API lives under `/api/v1` and is described in OpenAPI 3: browse it at
<http://localhost:3000/api/docs>, or fetch the JSON at `/api/docs.json`.

- **Sessions**: `POST /api/v1/auth/sign-in` sets an httpOnly cookie that every
  later request sends; `POST /api/v1/auth/sign-out` clears it.
- **CSRF**: requests that change data carry `X-Requested-With`, and are
  refused from origins that are not allowed.
- **Errors** share one shape, with `status` set to `failed` for a client error
  and `error` for a server error:

```json
{ "status": "failed", "message": "An account with this email already exists" }
```

## Database

MySQL 8, with users, classes, cohorts and modules on one side and the content
and the work of students on the other. The
[entity relationship diagrams](docs/architecture.md#database) show every table.

The schema changes only through numbered files in
[`back-end/db/migrations/`](back-end/db/migrations): add the next one (such as
`020_course_announcements.sql`), run `npm run db:migrate`, and check what is
applied with `npm run db:status`. A migration that has run is never edited.

## Testing

```bash
npm test                         # unit and integration tests of both apps
npm run test:unit -w back-end    # API logic, no database
npm run test:integration -w back-end   # API against a real MySQL (TEST_DB_NAME)
npm test -w front-end            # components and pages with Vitest
npm run test:e2e                 # browser journeys of the three roles
```

The integration tests drop and recreate `elearn_test` on each run. The
[end-to-end readme](e2e/README.md) explains the Playwright setup. CI runs all
of them, plus the secret scan and a smoke test of the production images, on
every push to `master` and every pull request.

## Deployment

`docker-compose.prod.yml` runs nginx serving the build and forwarding the API,
the API, the worker, a one-shot migration, MySQL and Redis, with the uploads on
a persistent volume. Put a TLS proxy in front of it, fill `.env.production`
from its example and run:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d
```

The [deployment guide](docs/deployment.md) covers the first install, HTTPS,
updates, backups and running without Docker.

## Security

Please report vulnerabilities privately as explained in
[SECURITY.md](SECURITY.md), not in a public issue.

## Roadmap

- Discussion forums per module.
- Course announcements from teachers.

Changes between versions are listed in the [changelog](CHANGELOG.md).

## Contributing

Contributions are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains the
setup, where things are, the checks a pull request must pass and the
[commit message rules](CONTRIBUTING.md#commit-messages). Everyone taking part
follows the [code of conduct](CODE_OF_CONDUCT.md). The
[developer guide](docs/Guide.md) walks through adding an endpoint, a screen or
a translation.

## Authors

- Ibrahim Hamdani ([@ibrahimn9](https://github.com/ibrahimn9))
- Lokman Zeddoun ([@lokmanzeddoun](https://github.com/lokmanzeddoun))
- Ayoub Kadri ([@kadri-ayoub-2022](https://github.com/kadri-ayoub-2022))

Built at the Ecole Supérieure en Informatique of Sidi Bel Abbès.

## License

E-Learn is released under the [MIT License](LICENSE).
