# E-Learn Platform

## Overview:
E-Learn Platform is a web-based application designed to facilitate distance learning and teaching for the Ecole Supérieure en Informatique de Sidi Bel Abbes. It provides a comprehensive set of features for teachers, students, and administrators to manage courses, resources, and assessments.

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
