# End-to-end tests

[Playwright](https://playwright.dev/) drives Chromium through the three journeys the platform exists for, against the real API, database and front-end build:

| Project   | Journey                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------- |
| `auth`    | Each seeded account signs in on the sign-in page; its session is saved in `.auth/<role>.json` for the next projects.    |
| `admin`   | Adds a cohort to the 2CS class, imports two students into it from a CSV file (one invited by email), then removes them. |
| `teacher` | Adds a chapter with a document, a quiz with a question and an assignment to the seeded module.                          |
| `student` | Reads the new chapter, takes the quiz (score 1) and hands in the assignment.                                            |

`student` runs after `teacher`, whose quiz and assignment it uses. Everything a run creates carries the run id (`E2E quiz lq3k9x2`), so runs never collide on the same database.

## Running them

The tests need a migrated and seeded database (`npm run db:migrate && npm run db:seed` in `back-end/`) and an SMTP server for the invitation email (MailHog from the compose file).

```bash
npm ci                                          # at the repository root, once for every app
cd e2e
npx playwright install chromium

npm test                                        # starts the API and `vite preview` (build the front-end first)
E2E_BASE_URL=http://localhost:5173 npm test     # uses apps already running, e.g. `docker compose up`
npm run test:headed                             # watch the browser
npm run report                                  # the last HTML report, with a trace of each failure
```

| Variable                          | Default                        | Use                                                   |
| --------------------------------- | ------------------------------ | ----------------------------------------------------- |
| `E2E_BASE_URL`                    | `http://localhost:4173`        | Front-end to test; when set, nothing is started       |
| `E2E_API_URL`                     | `http://localhost:3000/api/v1` | API (health check, test data lookups)                 |
| `E2E_MODULE`                      | `Software Engineering`         | Module the teacher fills and the student follows      |
| `SEED_*_EMAIL`, `SEED_*_PASSWORD` | the seed's defaults            | Accounts to sign in with, as given to the seed script |

The API allows only `FRONTEND_URL` (and `CORS_ORIGINS`): set it to the front-end being tested.

CI runs the journeys after the back-end and front-end jobs, on a fresh MySQL with MailHog, and keeps the HTML report of a failed run for a week.

## Writing a test

Find elements as a user does, by role and accessible name (`getByRole("button", { name: "Add quiz" })`, `getByLabel("Deadline")`), not by CSS classes. Let `expect` wait for what should appear instead of adding timeouts. The helpers in `tests/support.js` pick SelectMenu options, confirm a delete, open a page from the menu, and name what a run creates.
