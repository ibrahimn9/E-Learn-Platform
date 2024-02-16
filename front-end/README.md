# E-Learn front-end

React 18 single-page app built with Vite and Tailwind CSS. It talks to the API in `../back-end`.

## Getting started

```bash
cp .env.example .env    # VITE_API_URL points at the API, http://localhost:3000 by default
npm install
npm run dev             # http://localhost:5173
```

## Scripts

| Script                 | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `npm run dev`          | Development server with hot reload                            |
| `npm run build`        | Production build in `dist/`                                   |
| `npm run preview`      | Serves the production build locally                           |
| `npm run lint`         | ESLint, warnings included (fails CI)                          |
| `npm run format`       | Formats `src/` with Prettier                                  |
| `npm run format:check` | Checks the formatting without writing (run in CI)             |
| `npm run typecheck`    | Type-checks the services, utils, context and hooks with `tsc` |

## Conventions

- **Formatting** is Prettier's job (`.prettierrc.json`: 100 columns, double quotes). Do not hand-format, run `npm run format`.
- **Effects** declare every dependency (`react-hooks/exhaustive-deps` is an error). A data loader used by an effect is wrapped in `useCallback` with the values it reads, so it reloads when they change.
- **List keys** come from the data (`key={module.id}`), never the array index (`react/no-array-index-key`).
- **Server data** goes through TanStack Query: the hooks in `src/queries/hooks.js` (`useUsers`, `useTeacherModules`, `useModuleContent`...) cache it under the keys of `src/queries/keys.js`. After a change, invalidate the narrowest key that covers it (`queryClient.invalidateQueries({ queryKey: keys.cohorts })`) instead of keeping a "refetch" flag. Logging out clears the cache.
- **Shared helpers** live in `src/utils/`. A component file exports components only, so fast refresh keeps working.
