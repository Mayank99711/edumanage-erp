# Architecture and refactor scope

## Responsibilities

React entrypoint -> app providers and routing -> feature pages -> shared axios client -> Express API -> domain policies and services -> Prisma -> PostgreSQL. Authentication/authorization runs at the API, not just route guards. Public discovery is distinct from protected tenant workspaces. Native academic models are retained; specialized institutions use template-driven hierarchy, assignments and activities. Read-receipt persistence is separate from business approval state.

## Actual source moves

- `frontend/src/pages/*` -> `frontend/src/features/public/*` (including the corresponding CSS and public data helpers).
- `frontend/src/components/Layout.jsx` -> `frontend/src/features/public/PublicLayout.jsx`.
- `frontend/src/components/footer/MainFootor.jsx` -> `frontend/src/features/public/components/MainFooter.jsx`.
- `frontend/src/context/*` -> `frontend/src/app/providers/*`.
- `frontend/src/routes/ProtectedRoute.jsx` -> `frontend/src/app/routing/ProtectedRoute.jsx`.
- `frontend/src/main.jsx` now mounts `app/App.jsx`; router, lazy loading and provider composition reside in `App.jsx`.
- Import paths and affected regression tests were updated. No business URL, authorization rule or Prisma model is changed by the refactor itself. The latest prior notification migration is retained.

Backend already follows feature/domain organization. Existing module boundaries and route paths remain rather than introducing needless generic controller/service/repository folders or changing persistence contracts. New `hosting` directory contains private preview hosting and guards. Further decomposition of larger domain routes should use dedicated regression tests and be done incrementally.

## Hosting

Local Vite and API are loopback-only. For phone testing, compile Vite with a relative `/api/v1` URL, then serve `frontend/dist` from Express alongside the API under one HTTPS origin through Tailscale Serve. No database or dev-server port is publicly exposed. Unknown API URLs keep their API 404; SPA routes fall back to the built index. Private uploads remain outside static files. Preview disables real provider integrations and is intended for functional checks only.

## Feature-level decomposition (second refactor)

The first engineering upgrade reorganized the root folders. The second separates actual presentation and feature responsibilities while keeping public imports and route contracts stable. The pattern is:

- The feature entry point checks route membership and composes its workspace.
- A workspace owns existing state, API requests, workflow transitions and callbacks.
- `components/` contains tables, editors, dialogs and smaller UI parts with explicit props.
- `model/` contains feature-specific configuration, formats and pure helpers; `hooks/` contains reusable stateful hooks when a feature needs them.
- Shared public data and institution cards are imported directly by consumers. The lazy `Discovery` route is no longer a static dependency of those consumers.

Admissions, academics, institute administration, operations, fees, assessments, LMS, attendance, timetable, hierarchy, student/parent workspace and discovery are decomposed. Other files may still need incremental refactoring; a file move alone is not sufficient to claim separation of concerns. No new dependency or database model is needed. Existing domain/API contracts are preserved.

The students backend entry point retains the original origin, authentication, tenant, role and error middleware. It delegates to `routes/directory.js`, `routes/lifecycle.js`, `routes/guardians.js` and `routes/membership.js` in the original registration order. Request validators live in `validation.js`; shared projections and route helpers live in `route-helpers.js`. The original route handler bodies are preserved, not rewritten into speculative generic controllers. Further service/repository extraction across the other backend domains is a distinct activity requiring domain-level regression tests.

Before publishing, run `npm run test:all`, `npm run build`, `npm run repo:check` and perform browser smoke tests (including dialogs, admissions, fee and guardian operations). A passing syntax or import check is not a browser test.

## Third refactor: consistent feature layout and layered core backend

The former feature entry points now live in `features/<domain>/pages/`. Reusable feature UI lives in `components/`, pure configuration and view models in `model/`, feature CSS in `styles/`, and stateful reuse in `hooks/`. Public discovery and notifications have dedicated API adapters using the existing credentialed client. Shared Institute/Portal shells live in `src/layouts/`; route recovery and scroll reset live in `src/app/routing/`. Move imports and source-based tests together. Retain one implementation; do not create empty folders merely to make a directory tree look complete.

Library and digital library, facility catalogue, subscriptions and operational reports now have real feature homes. Shared generic operational components remain in `operations`, while their existing field specifications come from feature-specific model files for library, HR/payroll, accounting, communication, transport, hostel, certificates and college academics. All sixteen original form definitions were compared with the earlier source for exact equality. Generic registers are deliberately reused rather than cloned per domain. No new business functionality is claimed.

Backend reference domains: Academics, Branches, Public Discovery, Notifications. Routes register the original HTTP methods, paths, auth, role, permission and origin policies. Controllers handle validated request/response mapping. Services own workflow decisions and transaction boundaries. Repositories own extracted Prisma queries and receipt writes. Academic validation and dependency policy remain explicit, and notification feed queries remain in its existing source policy where extraction would require a broader security review. Existing student-route decomposition remains. Other domains require incremental controller/service/repository work; do not imply full application layering has been completed.

Migration files, Prisma schema, environment templates, package lock and dependency configuration are unchanged. Cleanup is explicit: only empty directories under the two source roots are removed, and local `.bak` source files are moved into the external source backup. Git history and database data are untouched. Before publishing, repeat the full test/build/repository checks and browser workflows. The sandbox did not contain all npm dependencies or a working PostgreSQL server.

## Product-readiness increment

Student/Parent Portal and Employee Workspace now follow the route/controller/service/repository pattern. The seven existing learner/guardian read endpoints and the employee profile route retain their response envelopes, authorization and tenant constraints. Enrollment history and published summary scope, image-key redaction and active employee-role projection have focused tests. The public layout default export now references its declared component; source checks alone are not a runtime acceptance test. No new migration, dependency, API path or fixture is introduced by this increment.
