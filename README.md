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

## Key Features:
- Teachers can upload courses, tutorial sheets, practical work sheets, and MOOCs.
- Students can access and download courses, follow MOOCs, and complete assessments.
- Administrators can enroll students in courses, create cohorts, and manage user roles and permissions.

## Technologies Used:
- Frontend: React.js, HTML5, CSS3, JavaScript
- Backend: Node.js, Express
- Version Control: Git, GitHub
- Project Management: Trello
- Design and Modeling: draw.io

## Getting Started:
With Docker, one command starts MySQL, MailHog, the API and the web app:

```bash
docker compose up    # web app on http://localhost:5173, emails on http://localhost:8025
```

Without Docker, with Node 20 and a MySQL 8 server:

```bash
npm ci                                   # every app, from the root
cp back-end/.env.example back-end/.env   # then set the database and SMTP settings
cp front-end/.env.example front-end/.env
npm run db:migrate && npm run db:seed    # schema, then demo accounts
npm run dev                              # API on :3000 and web app on :5173
```

Each app has its own readme: [API](back-end/README.md), [web app](front-end/README.md).
Every environment variable is described in the [configuration reference](docs/configuration.md).
With the API running, its endpoints are documented at <http://localhost:3000/api/docs>.
How the parts fit together is drawn in the [architecture document](docs/architecture.md).

To run it in production, see the [deployment guide](docs/deployment.md).
Changes between versions are listed in the [changelog](CHANGELOG.md).

## License:
This project is licensed under the [MIT License](LICENSE).
