# Security policy

E-Learn stores the accounts, grades and submitted work of students, so security reports are taken seriously and handled before any other work.

## Supported versions

Only the latest version on the `master` branch receives security fixes. There are no maintained release branches.

## Reporting a vulnerability

**Do not open a public issue, pull request or discussion for a vulnerability.**

Report it privately through GitHub: open the repository's **Security** tab, then **Report a vulnerability**. Only the maintainers can read the report.

Please include:

- what an attacker can do, and with which role (anonymous visitor, student, teacher, admin);
- the steps or a request (curl, HTTP file, script) that reproduces it against a local stack (`docker compose up`);
- the commit you tested;
- any fix you have in mind.

Never test against a deployment you do not own, and never access, change or delete other people's data, even to prove a point.

## What happens next

| When              | What                                                                           |
| ----------------- | ------------------------------------------------------------------------------ |
| Within 3 days     | The report is acknowledged.                                                    |
| Within 10 days    | You get an assessment: accepted (with a severity) or declined (with a reason). |
| Once a fix is out | A GitHub security advisory is published, crediting you unless you prefer not.  |

## Scope

In scope: the API (`back-end/`), the web app (`front-end/`), the database migrations and the Docker setup in this repository.

Out of scope: denial of service by sheer volume, reports from automated scanners without a working proof, missing security headers that have no exploitable effect, and the dependencies themselves (report those to their maintainers; tell us if E-Learn uses them in a vulnerable way).

## For maintainers

- Run `npm run audit` in `back-end/` and `front-end/` before deploying: it fails on high and critical advisories of production dependencies. Versions are pinned, so an upgrade is always a deliberate, tested change.
- Secrets never go in the repository: configuration is read from the environment (see `back-end/.env.example`). The pre-commit hook and CI scan new commits with gitleaks (`.gitleaks.toml`); `npm run secrets` scans the whole history. If a secret is committed anyway, rotate it first, then remove it from history.
