# Developer guide

How to make the usual changes to E-Learn, from the database to the screen.
Read the [contributing guide](../CONTRIBUTING.md) first for the workflow
(checks, commits, pull requests), and the readmes of the
[API](../back-end/README.md#project-structure) and the
[web app](../front-end/README.md#conventions) for the conventions of each
layer. This guide follows one feature through all of them: the in-app
notifications (`GET /api/v1/notifications` and the bell in the top bar).

## Adding an endpoint

An endpoint is a route, a controller, a service and usually a model. Each
file of a resource has the same name in its folder:

1. **Model** (`back-end/models/notification.model.js`): the SQL, and nothing
   else. Use `db.execute` with `?` placeholders (`db.query` for `IN (?)` and
   multi-row inserts); never build SQL from request values. Columns are
   snake_case, and rows come back in camelCase (`read_at` → `readAt`).
   Models are the only files allowed to import `config/database`; ESLint
   refuses it elsewhere.
2. **Service** (`back-end/services/notificationService.js`): the rules. It
   throws `new ApiError(message, status)` when a request cannot be served
   (`404` for a missing record, `409` for a conflict) and opens a
   transaction with `withTransaction` when several writes must succeed
   together. Services know nothing of `req` and `res`.
3. **Controller** (`back-end/controllers/notificationController.js`): reads
   the request, calls the service and answers. Wrap each handler in
   `asyncHandler` so a thrown error reaches the error handler. Answers are
   `{ data, meta? }` for reads and `{ message, data? }` for writes, `201` for
   a creation and `204` with no body for a deletion. Start each handler with
   its `@desc`, `@route` and `@access` comment.
4. **Validator** (`back-end/validators/`, or next to the route when it is
   short): every parameter, query value and body field, with the message
   the user will read. Reuse the helpers of `validators/common.js`
   (`requiredText`, `bodyId`, `bodyDate`, `listQuery`...) and end the list
   with `validate`.
5. **Route** (`back-end/routes/notificationRoute.js`): the method, the path
   and the middlewares in order: `protect` (signed in), `allowedTo(role...)`,
   `requireModuleAccess(...)` for anything that belongs to a module, the
   validator, then the controller. Wrap the router in `validateIdParams` so
   every `:somethingId` is checked to be a positive integer. A new router is
   mounted in `routes/index.js`.

An admin action that changes an account, a cohort, a class or a module also
goes through `audited("entity.verb", {...})` (`middlewares/audit.js`), so it
shows in the activity log.

## Documenting the endpoint

The [API reference](ApiDocumentation.md) at `/api/docs` is built from the
`@openapi` comment at the end of each route file. Describe the new path
there: its tag, a summary that names who may call it, the parameters, the
request body and the answers. Reuse what `config/openapi.js` already
defines: the `Page`, `Limit` and `Order` parameters, the `ListMeta` and
`Error` schemas and the `BadRequest`, `Unauthorized`, `Forbidden` and
`NotFound` answers.

YAML is picky inside `{ ... }`: quote a value that holds a comma or a colon
(`description: "Ready, processing or failed"`). Then run the unit tests:

```bash
npm run test:unit -w back-end
```

They fail when the document is not valid OpenAPI, when a route has no
description and when a description names a route that does not exist.

## Changing the database

Every change to the schema is a new file in `back-end/db/migrations/`,
numbered after the last one: `020_something.sql`. `npm run db:migrate` applies
the files it has not applied yet, in order, and records them in the
`schema_migrations` table; `npm run db:status -w back-end` lists them.

- Never edit a migration that was merged: databases have already run it.
  Fix it with the next one.
- Start the file with a comment that says why the change is made.
- Follow the schema's conventions: plural snake_case table names, an
  `id INT AUTO_INCREMENT PRIMARY KEY`, named foreign keys
  (`fk_notifications_user`) with the `ON DELETE` behaviour chosen on purpose,
  and an index for each column a list filters or sorts by.
- Dates are stored in UTC (`DATETIME`); the API and the web app convert them.
- When the demo data should show the new feature, extend
  `back-end/scripts/seed.js`. It must stay safe to run twice.

The integration tests build their database from the migrations, so a
broken migration fails them.

## Adding a screen

The web app reads the API in three layers:

1. **Service** (`front-end/src/services/notifications.js`): one function per
   endpoint, built on the shared `http` client, which sends the session
   cookie and the `X-Requested-With` header.
2. **Query hook** (`front-end/src/queries/hooks.js`): `useNotifications()`
   wraps the service in TanStack Query under a key of
   `front-end/src/queries/keys.js`. Components never call a service to read
   data; they use a hook, so the answer is cached and shared.
3. **Component**: shows the hook's `data`, a skeleton while `isPending`
   and `ErrorState` (the API's message and a retry button) on `isError`;
   `EmptyState` says when there is nothing yet. All three are in
   `front-end/src/components/ui/QueryState.jsx`. After a change
   (a mutation, or a direct service call), invalidate the narrowest key that
   covers it: `queryClient.invalidateQueries({ queryKey: keys.notifications })`.

Each role has its own area (`front-end/src/areas/`) where its pages are
routed, under `/admin/:id`, `/teacher/:id` or `/student/:id`. A form uses
`useZodForm` with a schema of `front-end/src/forms/schemas.js`; its rules
repeat the limits of the API validator, so both give the same messages.

## Translating the interface

The interface is in English, French and Arabic. The English sentence is the
key, so write the text in English inside `t()`:

```jsx
const { t } = useTranslation();
<h2>{t("Notifications")}</h2>
<p>{t("New quiz in {{module}}", { module: quiz.moduleName })}</p>
```

Then add the translations to `front-end/src/i18n/fr.json` and `ar.json`,
under the same English key. A test reads every `t("...")` of the sources and
fails when a catalogue lacks one of them.

- **Plurals** use `count`: `t("{{count}} students", { count })`. Give the
  forms in `en.json` (`_one`, `_other`), in `fr.json` and in `ar.json`, which
  also has `_zero`, `_two`, `_few` and `_many`. Use `count` only for a
  plural; name other numbers differently (`{{total}}`).
- **Validation and API messages** are English sentences too. They are
  translated where they are shown, through `translateMessage`
  (`front-end/src/i18n/messages.js`): add a sentence to the catalogues, or a
  template to `TEMPLATES` when the message is built around a value.
- **Arabic is written right to left.** Use the logical Tailwind classes
  (`ms-2`, `pe-4`, `start-0`, `text-start`) rather than `ml-2` or `left-0`,
  and check the screen once in Arabic.

## Testing the change

| Change                      | Test                                                                         |
| --------------------------- | ---------------------------------------------------------------------------- |
| A rule in a service or util | A unit test in `back-end/tests/unit/`                                        |
| An endpoint                 | An integration test in `back-end/tests/integration/` (Supertest, real MySQL) |
| A component or a hook       | A Vitest test next to it: `NotificationBell.test.jsx`                        |
| A whole journey             | A Playwright test in `e2e/tests/`                                            |

An integration test signs in with the agents of
`back-end/tests/integration/helpers/` (they keep the session cookie and send
the headers the browser sends) and checks both the answer and what the
database holds after it. The integration tests share one database, so they
run one file after the other (`--runInBand`, as the npm script does).

Before pushing, run what CI runs:

```bash
npm run check
```
