# Architecture

How E-Learn is put together: the parts that run, the database they share,
how a session works and who may do what. The diagrams are written in
[Mermaid](https://mermaid.js.org/), which GitHub draws in place.

## System

```mermaid
flowchart LR
    browser["Browser<br/>React single-page app"]
    subgraph web["Web container"]
        nginx["nginx<br/>built app + proxy"]
    end
    subgraph api["API container"]
        express["Express API<br/>/api/v1, /api/docs"]
    end
    subgraph jobs["Worker container (optional)"]
        worker["BullMQ worker<br/>FFmpeg"]
    end
    mysql[("MySQL 8")]
    storage[("File storage<br/>STORAGE_DIR")]
    redis[("Redis 7<br/>job queue")]
    smtp["SMTP server"]

    browser -- "HTTPS" --> nginx
    nginx -- "/api, /uploads, /videos, /img, /avatars" --> express
    express --> mysql
    express --> storage
    express -- "auth emails" --> smtp
    express -. "queues jobs" .-> redis
    redis -.-> worker
    worker --> mysql
    worker --> storage
    worker -- "notification emails" --> smtp
```

| Part          | What it does                                                                                                                                                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web app       | React 18 built by Vite. nginx serves the build and forwards the API and file paths to the API, so the browser sees one origin. In development, Vite serves the app on port 5173 and the browser calls the API on port 3000.      |
| API           | Express 4. Everything the app reads or changes goes through `/api/v1`; uploaded files are served by the API too, after checking that the user may see them.                                                                      |
| MySQL         | Every record. The schema is built by the migrations of `back-end/db/migrations`.                                                                                                                                                 |
| File storage  | A folder on disk (`STORAGE_DIR`, a volume in production): course documents, assignment statements and submissions, videos and their thumbnails, profile pictures. The database keeps the paths.                                  |
| Redis, worker | Optional. With `REDIS_URL` set, the API queues video processing and notification emails in Redis and the worker runs them, so uploads and grading answer at once. Without it, the API runs the same jobs itself after answering. |
| SMTP          | Invitations, email verification, password resets and, for students who want them, notification emails. MailHog catches them in development.                                                                                      |
