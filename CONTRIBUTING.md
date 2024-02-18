# Contributing to E-Learn

Thank you for helping. This guide gets you from a fresh clone to a merged change.

## Ground rules

- Be kind: everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).
- Security problems are reported privately, never in an issue: see [SECURITY.md](SECURITY.md).
- Discuss a large change in an issue before writing it, so nobody's work is wasted.

## Setting up

You need Node.js 20 (`nvm use` reads `.nvmrc`) and Docker.

```bash
git clone https://github.com/ibrahimn9/E-Learn-Platform.git
cd E-Learn-Platform
docker compose up          # MySQL, MailHog, the API on :3000 and the web app on :5173
```

The API migrates and seeds the database when it starts. Sign in as `admin@elearn.local`, `teacher@elearn.local` or `student@elearn.local`, with the passwords set by `SEED_*_PASSWORD` in `docker-compose.yml`. Every email the API sends lands in MailHog (http://localhost:8025).

To run an app outside Docker, start only the database and mail catcher (`docker compose up mysql mailhog`), then follow [back-end/README.md](back-end/README.md) and [front-end/README.md](front-end/README.md).

## Where things are

| Folder       | What it holds                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `back-end/`  | Express API: routes → middlewares → validators → controllers → services → models, SQL migrations in `db/migrations/`. |
| `front-end/` | React app (Vite, Tailwind, TanStack Query, React Hook Form + Zod). Its README lists the conventions and the UI kit.   |
| `e2e/`       | Playwright journeys of the admin, the teacher and the student.                                                        |
| `docs/`      | Project documentation.                                                                                                |

## Making a change

1. Branch from `master`: `git switch -c short-description`.
2. Keep the change to one subject. A refactoring and a feature are two pull requests.
3. Add or update tests:
   - API behaviour → an integration test in `back-end/tests/integration/` (supertest against a real MySQL);
   - a pure function → a unit test in `back-end/tests/unit/`;
   - a component → a test next to it (`Thing.test.jsx`, Vitest + Testing Library);
   - a whole journey that changed → `e2e/tests/`.
4. A database change is a **new** migration file (`db/migrations/013_*.sql`). Never edit one that was merged: databases already ran it.
5. A new environment variable goes in `back-end/.env.example` (or `front-end/.env.example`) with a comment.
6. Run the checks CI runs:

```bash
cd back-end  && npm run lint && npm run typecheck && npm run test:coverage
cd front-end && npm run lint && npm run format:check && npm run typecheck && npm run test:coverage && npm run build
cd e2e       && npm test      # needs a migrated, seeded database (see e2e/README.md)
```

7. Open a pull request and fill in its template. CI must be green before review.

## Style

- The front-end is formatted by Prettier (`npm run format`) and linted with the React, hooks and accessibility rules; the back-end is linted by ESLint and indented with tabs. `.editorconfig` sets your editor up for both.
- Write code for the next reader: names that say what things are, comments that say why, not what.
- Anything a user clicks is a `<button>` or a link with an accessible name; every field has a label. The front-end README explains the conventions in detail.
- API errors keep the shape `{ status, message, errors?: [{ field, message }] }`, so forms can show them under their fields.

## Reviews

A maintainer reviews every pull request. Expect questions about behaviour, tests and naming rather than taste. When you push fixes, reply to each comment so the reviewer knows it was handled.
