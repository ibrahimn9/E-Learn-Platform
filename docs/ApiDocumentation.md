# REST API Docs (E-Learn)

The API reference is generated from the code, so it always matches the
running version. Start the API (`npm run dev` in `back-end/`) and open:

- <http://localhost:3000/api/docs>: every endpoint with its parameters, bodies
  and answers. Sign in through `POST /auth/sign-in` on that page and the other
  calls are sent with your session.
- <http://localhost:3000/api/docs.json>: the OpenAPI 3 document, to import into
  Postman or Insomnia or to generate a client.

All endpoints live under `/api/v1`. Requests that change something (every
method but GET) need the header `X-Requested-With: XMLHttpRequest`, and errors
share one shape: `{ "status": "failed", "message": "…", "errors": [...] }`.

The descriptions come from the `@openapi` comments in
[`back-end/routes/`](../back-end/routes). Change them together with the route;
the unit tests fail when a route is missing from the document.
