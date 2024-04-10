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

To run the apps outside Docker, start only the database and mail catcher (`docker compose up mysql mailhog`), then, at the root:

```bash
npm ci                # every app's dependencies, from the one package-lock.json (npm workspaces)
npm run db:migrate && npm run db:seed
npm run dev           # the API on :3000 and the web app on :5173, side by side
```

Each app's README ([back-end](back-end/README.md), [front-end](front-end/README.md)) covers its configuration. Add a dependency with `npm install --save-exact <name> -w <app>` from the root; never run `npm install` inside an app folder, which would create a second lockfile.

### Git hooks

`npm ci` also installs two git hooks (husky):

- **pre-commit** lints and formats the staged files (lint-staged), then scans them for secrets with [gitleaks](https://github.com/gitleaks/gitleaks#installing) if it is installed. Install it: CI scans every pushed commit anyway and fails on a leak, which is then already public.
- **commit-msg** checks the message against the rules below.

A value that only looks like a secret (a test password) belongs in a test file or gets a `gitleaks:allow` comment at the end of its line; `.gitleaks.toml` lists the other exceptions.

## Where things are

| Folder       | What it holds                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `back-end/`  | Express API: routes → middlewares → validators → controllers → services → models, SQL migrations in `db/migrations/`.           |
| `front-end/` | React app (Vite, Tailwind, TanStack Query, React Hook Form + Zod). Its README lists the conventions and the UI kit.             |
| `e2e/`       | Playwright journeys of the admin, the teacher and the student.                                                                  |
| `docs/`      | Project documentation, listed in [docs/README.md](docs/README.md); the [developer guide](docs/Guide.md) walks through a change. |

## Making a change

1. Branch from `master`: `git switch -c short-description`.
2. Keep the change to one subject. A refactoring and a feature are two pull requests.
3. Add or update tests:
   - API behaviour → an integration test in `back-end/tests/integration/` (supertest against a real MySQL);
   - a pure function → a unit test in `back-end/tests/unit/`;
   - a component → a test next to it (`Thing.test.jsx`, Vitest + Testing Library);
   - a whole journey that changed → `e2e/tests/`.
4. A database change is a **new** migration file, numbered after the last one (`db/migrations/020_*.sql`). Never edit one that was merged: databases already ran it.
5. A new environment variable goes in `back-end/.env.example` (or `front-end/.env.example`) with a comment.
6. Run the checks CI runs:

```bash
npm run check         # lint, format, types, unit and component tests, build: API and web app
npm run test:coverage # the tests again, failing under the coverage floors
npm run test:e2e      # the browser journeys; needs a migrated, seeded database (see e2e/README.md)
```

7. Note the change under **Unreleased** in [CHANGELOG.md](CHANGELOG.md) when users or those running E-Learn would notice it.
8. Open a pull request and fill in its template. CI must be green before review.

## Commit messages

Commits are read in `git log`, in blame and in release notes long after the pull request is closed, so they explain themselves:

- **One subject per commit.** If the message needs "and" to describe two unrelated things, make two commits.
- **The subject is an order, in plain words**, starting with a capital letter, under 72 characters, without a final period and without a `type(scope):` prefix: "Add a CSV export of the gradebook", "Fix the quiz timer after a page reload", "Let teachers reorder chapters". Name what changes for the user or the developer, not the file you edited.
- **The body says why**, after a blank line and wrapped at 72 characters: the problem, the chosen fix and what a reviewer might find surprising. Small, obvious changes may skip it.
- **References go last**: `Closes #12`.

```text
Keep a student's answers when sending a quiz fails

A network error used to close the quiz and lose every answer, while the
timer kept running on the server. The answers now stay on screen with
the error, and sending again is allowed until time is up.

Closes #48
```

Run `git config commit.template .gitmessage` once to get these reminders in your editor. Messages such as "fix problems", "wip" or "half assignments done" are rejected in review.

## Branches and pull requests

- `master` always builds, passes CI and can be deployed.
- Work on a short-lived branch named after the change (`gradebook-export`, `fix-quiz-timer`) and merge it through a pull request.
- Pull requests are merged with **squash and merge** when their commits are work in progress, so the pull request title becomes the commit subject (it follows the rules above); a branch whose commits are each meaningful is merged as is, rebased on `master`.
- Delete the branch once merged.

## Releases

Versions follow [Semantic Versioning](https://semver.org): a major version when those who run E-Learn must act (a breaking API change, a new required variable, a migration that needs downtime), a minor one for features, a patch for fixes. Releases are cut from `master` by a maintainer:

```bash
npm run release -- 1.2.0     # CHANGELOG.md: Unreleased becomes 1.2.0; every package.json gets the version
git commit -am "Release 1.2.0"
git tag -a v1.2.0 -m "E-Learn 1.2.0"
git push origin master v1.2.0
```

The tag starts the [release workflow](.github/workflows/release.yml): it runs the whole CI pipeline on the tagged commit, pushes the `elearn-api` and `elearn-web` images to the GitHub Container Registry (tagged with the version and `latest`), and publishes a GitHub release with that version's changelog section as notes.

Dependencies stay pinned to exact versions and are updated on purpose, in their own pull request, rather than by a bot; run `npm run audit` before a release to see known vulnerabilities in the production dependencies.

## Style

- The front-end is formatted by Prettier (`npm run format`) and linted with the React, hooks and accessibility rules; the back-end is linted by ESLint and indented with tabs. `.editorconfig` sets your editor up for both.
- Write code for the next reader: names that say what things are, comments that say why, not what.
- Anything a user clicks is a `<button>` or a link with an accessible name; every field has a label. The front-end README explains the conventions in detail.
- API errors keep the shape `{ status, message, errors?: [{ field, message }] }`, so forms can show them under their fields.

## Reviews

A maintainer reviews every pull request. Expect questions about behaviour, tests and naming rather than taste. When you push fixes, reply to each comment so the reviewer knows it was handled.
