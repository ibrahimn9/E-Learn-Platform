# Changelog

Every notable change of E-Learn, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html): a major version
for changes that need action from those who run it (a breaking API change, a
new required variable), a minor one for features, a patch for fixes.

Add a line under **Unreleased** in the pull request that makes the change;
`npm run release -- <version>` turns that section into the next release (see
[CONTRIBUTING.md](CONTRIBUTING.md#releases)).

## [Unreleased]

The first versioned release: the prototype of 2024 reworked into a
maintainable, tested and deployable application.

### Added

- Production Docker images for the API and the web app (nginx serving the
  build and forwarding the API), `docker-compose.prod.yml` and a
  [deployment guide](docs/deployment.md).
- A one-command development stack (`docker compose up`) with MySQL, MailHog
  and, optionally, Redis and a worker.
- Versioned SQL migrations (`npm run db:migrate`) and an idempotent seed
  script, with `--admin-only` for production installs.
- Video uploads processed in a background job: H.264/AAC MP4 at most 720p,
  a thumbnail and the duration, through Redis and `npm run worker` in
  production.
- Invitations by email for imported students and new teachers, email
  verification and password reset, with one template per email.
- Pagination, sorting and filtering on every list endpoint.
- Server-side quiz rules: time window, duration, a single attempt, scoring
  of multiple-answer questions as sets.
- Students can replace a submission until the deadline; a list of all their
  assignments, and a history of the quizzes they took and the work they
  handed in, with marks and feedback.
- A profile page for every role: name, password (the current one is
  asked, and other sessions end) and a profile picture shown in the top bar.
- Grades: assignments are marked out of a maximum (20 by default) with
  written feedback, and each module has a gradebook of quiz scores,
  assignment grades and averages out of 20, which downloads as CSV.
- Learning progress kept on the server: finished documents, and the place
  reached in each video, where playback resumes; a video counts as watched
  at 90%. Each module shows how much of it a student finished.
- Dashboards with figures counted by the server: for admins, accounts,
  course content, activated accounts by class and weekly activity; for
  teachers, the work handed in and the quiz average of each module, the
  work waiting for a grade and the deadlines of the next two weeks.
- Notifications for students: a new quiz or assignment in their modules and
  the grade of their work appear under the bell of the top bar and are sent
  by email, which each student can turn off in their profile.
- Quizzes: questions with one right answer, true or false and short answers
  (compared without case, accents or extra spaces) besides several right
  answers; questions and options shuffled for each student; a question
  bank to copy questions from the module's other quizzes; students review
  their answers next to the right ones after the deadline, and teachers
  see each student's answers.
- Search from the top bar across the modules, documents and videos each
  user can open.
- A landing page for visitors: what E-Learn offers students, teachers and
  administrators, and how accounts are created.
- A dark theme: a switch in the top bar, on the landing and sign-in pages,
  and a choice in the profile between light, dark and the device's setting.
- Admins add classes from the cohorts page, and the student CSV import names
  a class as the app shows it (`2CS/ISI`) instead of by its id.
- An activity log for admins: who added, changed or deleted which account,
  cohort, class or module and when, with filters by record, action, dates
  and text (`GET /api/v1/audit-log`).
- The interface in English, French and Arabic (right to left), picked from
  the top bar, the landing or the sign-in page and remembered; dates,
  plurals and validation and server messages follow the chosen language.
- A user manual, guides for students, teachers and administrators with
  screenshots, a developer guide and an index of the documentation in
  [docs/](docs/README.md).
- A readme that presents the platform with screenshots, its stack and
  layout, and how to run, configure, test and deploy it.
- An [architecture document](docs/architecture.md): system and database
  diagrams, the session and email-link flows and the permissions of each role.
- An OpenAPI 3 reference of every endpoint, built from the route comments
  and served at `/api/docs` (Swagger UI) and `/api/docs.json`.
- Health check at `GET /api/v1/health`, structured JSON logs with a request
  id, graceful shutdown.
- An error boundary, 404 and 403 pages, loading skeletons, empty states and
  toasts in the web app; a responsive layout and a URL for each module tab.
- Tests: Jest unit and Supertest integration tests for the API, Vitest and
  Testing Library for the web app, Playwright journeys for the three roles,
  with coverage floors enforced in CI.
- GitHub Actions CI: lint, format, type-check, tests, coverage, build,
  end-to-end tests, a secret scan and a smoke test of the production images.
- npm workspaces with one lockfile, git hooks (lint-staged, commit message
  and secret checks), a contributing guide, a security policy, issue and
  pull request templates.

### Changed

- The API is organised around REST resources under `/api/v1`, with routes,
  validators, controllers, services and models in separate layers, and one
  response envelope (`{ message, data }`, errors as
  `{ status, message, errors }`).
- One naming convention across the schema and the API, and a single
  `users` table for every role.
- Configuration is read and validated in one place; every variable is
  listed in `.env.example`.
- The web app fetches data with TanStack Query, validates forms with React
  Hook Form and Zod, loads each role's area on demand, and works with a
  keyboard and a screen reader.
- Files are stored on local disk, in `STORAGE_DIR`, instead of Google Drive.
- Dependencies are pinned to exact versions.

### Fixed

- Quiz scoring, end time and duration checks, and results for teachers.
- CSV imports of students and teachers, moving students between cohorts,
  module and teacher lists that returned a single row.
- Crashes of the API on database errors, wrong HTTP status codes and
  internal errors sent to clients.
- Dates handled in UTC end to end.
- Files deleted from disk with their records.
- Many broken calls, crashes and typos in the web app.

### Security

- Removed a leaked Google service-account key, CSV files with plaintext
  passwords and hard-coded passwords from the repository. **They remain in
  the git history: rotate those credentials.**
- Sessions in an httpOnly, SameSite cookie, revoked on sign-out and password
  reset; CSRF protection on state-changing requests.
- One-time tokens are hashed, scoped and expire; reset tokens are no longer
  returned by the API, and the API no longer reveals which emails exist.
- Every route requires authentication and the right role, and checks that
  the user belongs to the module the resource is part of; correct answers
  are hidden from students.
- Uploaded files are served only to users allowed to see them, with
  sanitised names and type and size limits.
- A configured CORS origin, helmet headers, body size limits, rate limits on
  sign-in and email endpoints, and a password policy.

[Unreleased]: https://github.com/ibrahimn9/E-Learn-Platform/commits/master
