# Contributing

Work in a feature branch and use focused commits. Preserve `backend/prisma/migrations` after application; propose additive schema changes and test on a disposable or restored database. No reset of existing data.

- Backend: keep route validation, authorization, domain policy and database transactions in the relevant module. Extract services/repositories only when they clarify responsibilities. Do not move logic solely to satisfy a generic folder template.
- Frontend: put feature-specific pages, hooks and styles in `features/<domain>`; reusable controls in `components/ui`, workspace shells in `components/shared`, router/providers in `app`. Keep API access in `api/client.js`; do not add hard-coded hosts or credentials.
- Add tests for positive/negative workflows, tenant isolation, authorization, idempotency and error cases. Run `npm run db:validate`, `npm run test:all`, `npm run build`, `npm run repo:check` before PR. Document integration and device checks that were not performed.
- Never include real fixtures or secrets in a PR. Test data must be explicitly synthetic and tenant-scoped. Review CI and do not label an untested change production-ready.

### Feature conventions

Place route entrypoints under `features/<domain>/pages`, reusable views under `components`, pure models under `model`, domain API calls under `api`, hooks under `hooks`, and CSS under `styles`. Do not create empty scaffolding or duplicate shared CRUD. Use the Academics/Branches backend layers as reference examples: route policy wiring, controller validation, service transaction orchestration, repository Prisma operations. Preserve authorization, tenant filters, audit history, response shapes and transaction semantics when refactoring a domain. Add behavior-based regression tests before moving on.
