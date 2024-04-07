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
