# E-Learn front-end

React 18 single-page app built with Vite and Tailwind CSS. It talks to the API in `../back-end`.

## Getting started

The repository is an npm workspace: install once, from its root (`npm ci`), and every app gets its dependencies from the single `package-lock.json`. Then, in this folder:

```bash
cp .env.example .env    # VITE_API_URL points at the API, http://localhost:3000 by default
npm run dev             # http://localhost:5173
```

The variables are described in the [configuration reference](../docs/configuration.md#web-app).

To add a dependency, run `npm install --save-exact <name> -w front-end` from the root.

## Scripts

| Script                  | What it does                                                  |
| ----------------------- | ------------------------------------------------------------- |
| `npm run dev`           | Development server with hot reload                            |
| `npm run build`         | Production build in `dist/`                                   |
| `npm run preview`       | Serves the production build locally                           |
| `npm run lint`          | ESLint, warnings included (fails CI)                          |
| `npm run format`        | Formats `src/` with Prettier                                  |
| `npm run format:check`  | Checks the formatting without writing (run in CI)             |
| `npm run typecheck`     | Type-checks the services, utils, context and hooks with `tsc` |
| `npm test`              | Runs the component tests once (Vitest, run in CI)             |
| `npm run test:watch`    | Reruns the tests touched by each save                         |
| `npm run test:coverage` | Tests with a coverage report in `coverage/` (run in CI)       |

## Conventions

- **Formatting** is Prettier's job (`.prettierrc.json`: 100 columns, double quotes). Do not hand-format, run `npm run format`.
- **Effects** declare every dependency (`react-hooks/exhaustive-deps` is an error). A data loader used by an effect is wrapped in `useCallback` with the values it reads, so it reloads when they change.
- **List keys** come from the data (`key={module.id}`), never the array index (`react/no-array-index-key`).
- **Server data** goes through TanStack Query: the hooks in `src/queries/hooks.js` (`useUsers`, `useTeacherModules`, `useModuleContent`...) cache it under the keys of `src/queries/keys.js`. After a change, invalidate the narrowest key that covers it (`queryClient.invalidateQueries({ queryKey: keys.cohorts })`) instead of keeping a "refetch" flag. Logging out clears the cache.
- **Forms** use React Hook Form with a Zod schema: `useZodForm(schema, { defaultValues })`. Each schema in `src/forms/schemas.js` is built from the rules of `src/forms/rules.js`, which copy the limits and messages of the API validators (`back-end/validators`), so mistakes show under their field before anything is sent. The API still checks everything: in the submit handler, `showServerErrors(error, form)` puts a 400's field messages under their fields and anything else in the form's `Alert`. Register inputs on `TextField` (also `multiline` and `select`) and `FileField`, and SelectMenu values with `SelectField`. Forms set `noValidate`, so the schema's messages replace the browser's.
- **Accessibility** is linted (`eslint-plugin-jsx-a11y`): anything clickable is a `<button>` or a `<Link>`, never a `<div>`; every field has a `<label>`; decorative images get `alt=""` and icons `aria-hidden`. Text colours from the Tailwind palette keep a 4.5:1 contrast on white and on the page background, so do not lighten `gray` or `blueState`. `SelectMenu` implements the WAI-ARIA listbox keyboard pattern: reuse it rather than building another. Tabs that change the content of a page are links (`TabLinks`), one URL per tab.
- **Layout** belongs to `AreaLayout` (`src/components/layout/`), the layout route of the admin, teacher and student areas: skip link, sidebar from 640px wide and a drawer behind the menu button below, top bar, and `<main>`. A page renders only its own content. Add a section to an area's menu in `navigation.js`.
- **Code splitting**: each role's pages are in one lazy chunk (`src/areas/`), and so are the sign-in pages, so a student never downloads the admin charts. Import components from their own file, never through an index file that re-exports many: one import of it would pull all of them into the chunk.
- **Tests** sit next to what they test (`SignInForm.test.jsx` beside `SignInForm.jsx`) and use Vitest with React Testing Library in jsdom. Render with `renderWithProviders(ui, { url, path })` from `src/test/render.jsx` (a fresh query client and a router opened at `url`), find elements the way a user does (`getByRole`, `getByLabelText`, not CSS classes) and act with `user` from user-event. Mock the service modules (`vi.mock("../services/result")`), never axios; `apiError(status, message, errors)` builds a rejected request. A test of a component that counts time uses fake timers (see `QuizDetail.test.jsx`). To run the real services and query hooks, answer at the http layer instead: `vi.mock("../services/http", () => import("../test/fakeHttp"))`, then `api.on("GET", "/cohorts", { data: [...] })`; `api.calls` holds what was sent. CI fails when coverage falls under the thresholds of `vite.config.js` (lines 80%, branches 82%): raise them when tests are added, never lower them to merge. The pages and areas are left to the end-to-end journeys (`e2e/`) and are not counted.
- **Shared helpers** live in `src/utils/`. A component file exports components only, so fast refresh keeps working.

## UI kit

Reusable pieces live in `src/components/ui/`. Use them instead of styling a new one inline:

| Component                                             | Use it for                                                                                                                       |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `Modal`                                               | Every dialog: `aria-modal`, focus kept inside, Escape and a backdrop click close it, focus returns to the button that opened it. |
| `useConfirm()` (`ConfirmProvider`)                    | Confirming a destructive action: `if (!(await confirm({ title: "Delete this module?" }))) return;`. No `window.confirm`.         |
| `TextField`, `FileField`, `SelectField`               | Labelled form fields (input, textarea, native select, file, SelectMenu) with their hint and error linked for screen readers.     |
| `Button`, `Alert`                                     | Buttons (`primary`, `secondary`, `ghost`, `danger`; `type="button"` unless told otherwise) and a form's error message.           |
| `FilterBar`, `SelectMenu`, `SearchInput`              | The filters above a table. `SelectMenu` is a keyboard-usable listbox, single or multiple choice, with an optional search.        |
| `usePagination` + `Pagination`                        | Client-side pages of a filtered list; the page is clamped when the list shrinks.                                                 |
| `RowActions`                                          | The edit and delete buttons of a table row, labelled "Edit X" and "Delete X".                                                    |
| `QueryState`, `EmptyState`, `TableStatus`, `Skeleton` | Loading, error (with a retry) and empty states of a query.                                                                       |

Teacher pages are built from cards in `src/components/teacher/` (`ChapterCard`, `MoocCard`, `ResourceCard`, `AssignmentCard`, and `AddItemCard` for the "add" tile) and one modal per form (`AddChapterModal`, `AddDocumentModal`, `AddQuizModal`, `AddMoocModal`, `AddResourceModal`, `AddAssignmentModal`). A page only loads the data, wires the confirm dialogs and invalidates the query after a change.
