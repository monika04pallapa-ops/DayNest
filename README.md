# DayNest — clean frontend handoff

Original React/TypeScript frontend, with previous backend and deployment connections removed. No new backend or hosting provider has been selected.

## Run locally

Use Node.js 22 LTS (or a compatible newer LTS).

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Use `npm run build` for a production frontend build and `npm run typecheck` for TypeScript checks.

## Important limitations

This is a disconnected frontend, not a functional full-stack application. Landing, login, signup and password recovery screens remain. Real authentication, protected routes, database operations, reminders, email and AI features require a new backend. No mock login or security bypass was added. Existing frontend API call sites and types are retained for future integration. Google sign-in is disabled. Google Fonts remain as a visual asset, not a backend connection.

## Reconnection

Implement `src/lib/api.ts` against the new backend and adapt authentication and API response contracts as needed. Restore secure server-side authorization before enabling protected features. The original backend, migration scripts, backend integration tests, environment example, Git history and deployment configuration are not included. Keep the original ZIP separately for reference. No remote services or accounts were changed.
