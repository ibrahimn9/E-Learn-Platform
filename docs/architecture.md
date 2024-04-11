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

## Inside the API

A request goes through the same chain of middlewares before its handler:

```mermaid
flowchart TD
    req([Request]) --> log["Request log<br/>request id"]
    log --> sec["helmet, CORS<br/>body limits, hpp"]
    sec --> csrf{"Changes something?"}
    csrf -- "yes" --> check["Allowed Origin and<br/>X-Requested-With header"]
    csrf -- "no" --> route
    check --> route["Route: /api/v1/..."]
    route --> protect["protect<br/>session cookie → user and role"]
    protect --> role["allowedTo(role)"]
    role --> access["requireModuleAccess<br/>(module content)"]
    access --> validate["Validator<br/>params, query, body"]
    validate --> handler["Controller → service → model"]
    handler --> res([JSON answer])
    protect & role & access & validate & handler -. "error" .-> errors["Error handler<br/>{ status, message, errors }"]
```

Each step can stop the request: a missing session answers `401`, a wrong
role or module `403`, an invalid field `400` with the field's message. The
[API readme](../back-end/README.md#project-structure) describes each folder,
and the [developer guide](Guide.md) how to add an endpoint.

## Database

Twenty-eight tables (and `schema_migrations`, kept by the migration
runner), in snake_case, linked by foreign keys. Deleting a module deletes
its content: chapters, documents, videos, quizzes and assignments. Deleting
a teacher keeps their modules, quizzes and assignments and clears the link
to them (`SET NULL`); deleting a student deletes their answers, results and
submissions. A class that still has cohorts cannot be deleted. Dates are
stored in UTC.

### Accounts and the school year

```mermaid
erDiagram
    users ||--o| student_profiles : "a student has"
    cohorts |o--o{ student_profiles : "groups"
    classes ||--o{ cohorts : "is split into"
    users ||--o{ cohort_teachers : "teaches"
    cohorts ||--o{ cohort_teachers : "is taught by"
    modules ||--o{ module_cohorts : "is given to"
    cohorts ||--o{ module_cohorts : "follows"
    modules ||--o{ class_modules : "belongs to"
    classes ||--o{ class_modules : "has"
    modules ||--o{ module_teachers : "is taught by"
    users ||--o{ module_teachers : "teaches"
    users |o--o{ modules : "edits"
    users ||--o{ verification_tokens : "has"
    users ||--o{ notifications : "receives"
    users |o--o{ audit_log : "acts in"

    users {
        int id PK
        varchar full_name
        varchar email UK
        enum role "admin, teacher, student"
        tinyint is_verified
        int token_version
        varchar avatar
        tinyint email_notifications
    }
    student_profiles {
        int user_id PK
        int cohort_id FK
    }
    classes {
        int id PK
        varchar name
        varchar specialty
    }
    cohorts {
        int id PK
        int group_number
        int class_id FK
    }
    modules {
        int id PK
        varchar name
        varchar semester
        int editor_id FK
    }
    verification_tokens {
        int id PK
        int user_id FK
        char token "SHA-256 of the link's token"
        enum purpose "verify, reset"
        datetime expires_at
    }
```

A class (a year and specialty, such as 2CS) is split into cohorts, the
groups students belong to. A module is given to cohorts; its editor and the
teachers of `module_teachers` manage it, and the students of those cohorts
follow it.

### Course content and assessments

```mermaid
erDiagram
    modules ||--o{ chapters : "has"
    chapters ||--o{ documents : "holds"
    modules ||--o{ moocs : "has videos"
    modules ||--o{ resources : "links to"
    modules ||--o{ quizzes : "has"
    quizzes ||--o{ questions : "asks"
    questions ||--o{ options : "offers"
    quizzes ||--o{ student_quizzes : "attempt"
    quizzes ||--o{ quiz_answers : "answers"
    quizzes ||--o{ results : "scores"
    modules ||--o{ assignments : "has"
    assignments ||--o{ submissions : "receives"
    assignments ||--o{ files : "statement and work"
    assignments ||--o{ assignment_results : "grades"
    documents ||--o{ document_progress : "finished by"
    moocs ||--o{ mooc_progress : "watched by"

    quizzes {
        int id PK
        int module_id FK
        int duration "minutes"
        datetime time_end
        tinyint shuffle_questions
        tinyint review_after_deadline
    }
    questions {
        int id PK
        int quiz_id FK
        enum type "multiple, single, true_false, short_answer"
        double note "points"
    }
    student_quizzes {
        int student_id FK
        int quiz_id FK
        datetime started_at "the timer"
        datetime submitted_at
    }
    assignments {
        int id PK
        int module_id FK
        datetime time_end
        decimal max_grade
    }
    assignment_results {
        int assignment_id FK
        int student_id FK
        decimal grade
        text feedback
    }
    moocs {
        int id PK
        int module_id FK
        enum status "processing, ready, failed"
        int duration_seconds
    }
```

The progress, attempt, answer, result and submission tables also point to
the student in `users`, which the diagram leaves out to stay readable.

## Sessions and emails

The session is a JWT in an httpOnly, `SameSite=Lax` cookie named
`access_token` (`Secure` in production). JavaScript cannot read it, and the
API never trusts what it says about the role: each request loads the
account. The token carries the account's `token_version`; raising it (when
the person signs out or changes their password) ends every session of the
account at once.

### Signing in

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web app
    participant A as API
    participant D as MySQL
    U->>W: email and password
    W->>A: POST /auth/sign-in
    A->>D: account by email
    A->>A: bcrypt comparison
    alt wrong email or password
        A-->>W: 400 Invalid email or password
    else not verified yet
        A->>D: new verification token (hash)
        A-)U: verification email
        A-->>W: 200, verification required
    else verified
        A-->>W: 200 + Set-Cookie access_token (JWT: id, role, token version)
        W-->>U: the role's home page
        W->>A: every later request carries the cookie
        A->>D: account, is the token version the same?
        A-->>W: 401 when the session ended, else the answer
    end
```

One address may try to sign in ten times in fifteen minutes; after that the
API answers `429` until the window passes. The endpoints that send emails or
use a link allow five calls in fifteen minutes.

### Invitations, verification and password resets

The three links work the same way: the API emails a random token and stores
only its SHA-256 hash, with a purpose and an expiry. A link is used once.

| Link               | Sent when                                                  | Valid for  | Opens                          |
| ------------------ | ---------------------------------------------------------- | ---------- | ------------------------------ |
| Invitation         | An admin creates or imports the account without a password | 72 hours   | `/reset-password?token=...`    |
| Email verification | An unverified account signs in, or asks again              | 24 hours   | `/verify-email/:userId/:token` |
| Password reset     | Someone asks with **Forgot password?**                     | 30 minutes | `/reset-password?token=...`    |

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web app
    participant A as API
    participant D as MySQL
    U->>W: Forgot password? (email)
    W->>A: POST /auth/forgot-password
    A->>D: replace the reset token (hash, expiry)
    A-)U: email with the link
    A-->>W: 200, the same answer for an unknown email
    U->>W: opens /reset-password?token=…, new password
    W->>A: POST /auth/reset-password
    A->>D: valid reset token for this hash?
    A->>D: one transaction: use the token, save the bcrypt hash,<br/>mark the email verified, raise the token version
    A-->>W: 200
    W-->>U: sign in with the new password
```

The invitation is the same reset link, sent when the account is created
with a password nobody knows.

## Who may do what

Roles decide which pages and endpoints someone reaches; for anything inside
a module, membership decides too. A teacher manages the modules they edit
or teach, a student reads the modules given to their cohort, an admin sees
everything (`back-end/services/accessService.js`).

| Action                                                    |   Admin    |    Teacher    |                                  Student                                  |
| --------------------------------------------------------- | :--------: | :-----------: | :-----------------------------------------------------------------------: |
| Create, import and delete teacher and student accounts    |     ✓      |               |                                                                           |
| Manage classes, cohorts and modules, assign teachers      |     ✓      |               |                                                                           |
| Read the dashboard and the activity log                   |     ✓      |               |                                                                           |
| See a teacher's dashboard                                 |     ✓      |   their own   |                                                                           |
| Read a module's chapters, documents, videos and resources |     ✓      | their modules |                          their cohort's modules                           |
| Add chapters, documents, videos and resources             |            | their modules |                                                                           |
| Create and edit quizzes and their questions               |            | their modules |                                                                           |
| Take a quiz                                               |            | preview only  |                           once, within its time                           |
| Read quiz results and a student's answers                 |     ✓      | their modules | their own score; their answers after the deadline when the quiz allows it |
| Create and edit assignments                               |            | their modules |                                                                           |
| Hand in work                                              |            |               |                      until the deadline or the grade                      |
| Grade work                                                |            | their modules |                                                                           |
| Read and download the gradebook                           |     ✓      | their modules |                                                                           |
| Mark documents and videos as finished                     |            |               |                                     ✓                                     |
| Search                                                    | everything | their modules |                          their cohort's modules                           |
| Edit their own profile and password                       |     ✓      |       ✓       |                                     ✓                                     |

An uploaded file is served only to those who may read the record it
belongs to; a submitted file only to its author and the module's teachers.
