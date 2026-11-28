# EduManage ERP

Multi-tenant education management platform for institutions, administrators, instructors, employees, learners and guardians. React (JavaScript), Vite, Express 5, PostgreSQL and Prisma 6.19.3. The repository uses npm workspaces; one root lockfile provides reproducible dependencies.

**Status:** development / functional acceptance. Fourteen institution templates are present. Native School, Pre-School, Coaching, College and University workflows coexist with a reusable specialized hierarchy engine for the other nine types. Specialized fees, attendance, grading, parent linking and advanced research/lab workflows are not equivalent to the five native flows yet. Real payment processing is not production-enabled. Notifications are an in-app, current-state feed, not guaranteed offline delivery. Never use this preview with real student data.

## Product overview

EduManage connects a public education discovery website to a multi-tenant ERP. An applicant can explore published institutions, submit an institution-specific admission application, and receive authorized portal access only after institutional review and the required account activation. Institution staff manage academic and operational records in their own tenant. Learners and guardians use their own authorized workspaces rather than an administrative interface.

The platform is designed as a modular monolith, not a collection of microservices. Each institution has its own membership, academic configuration, records and permissions. Global institution types and discovery categories are separate from tenant-specific academic groups. Use explicit school, coaching or college mode where supported; hybrid mode is an intentional configuration, never an automatic conversion of existing records.

### Technology stack

| Layer | Technology |
|---|---|
| Web | React 19, JavaScript, Vite 6, React Router |
| UI | Tailwind CSS, Bootstrap utilities and shared shadcn-style components |
| HTTP | Axios, Express 5 REST API |
| Persistence | PostgreSQL, Prisma 6.19.3, versioned SQL migrations |
| Validation | Zod and domain-specific policy functions |
| Security | Database-backed hashed session tokens, scoped membership checks, permissions, rate limiting, Helmet, origin checks |
| Integrations | Optional Cloudinary, SMTP, test-only Razorpay |
| Engineering | npm workspaces, Node test runner, GitHub Actions, source export and private HTTPS preview |

## Product capabilities and implementation status

The following catalogue describes the 30 product areas. “Available” means an implementation exists in the source; it is not a claim that every scenario has passed browser, provider, or production acceptance. “Partial” marks explicitly known functional gaps. Specialized institutions do not automatically receive all native modules.

| # | Product area | Current implementation / scope |
|---:|---|---|
| 1 | SaaS Super Admin | Institution approval/publication, global configuration and platform access |
| 2 | Institution management | Tenant setup, branches, roles and website configuration |
| 3 | Users, roles and permissions | Session authentication, tenant membership, employee role permissions and account authorization |
| 4 | Academic structure | Native class, course and semester engines; specialized hierarchy templates and node management |
| 5 | Admissions and enquiries | Public/manual applications, review, enrollment and status history; specialized application workflow |
| 6 | Student management | Student directory, enrollment, lifecycle and audited corrections |
| 7 | Parent / guardian management | Authorized guardian linking to native enrollments; specialized parent linking partial |
| 8 | Teacher / staff management | Employee records, roles, invitations, assigned academic groups |
| 9 | Attendance | Native student/staff attendance, student check-ins and reviewer decisions; specialized attendance partial |
| 10 | Timetable | Native group scheduling and conflict checks; specialized learning activities are not a full timetable engine |
| 11 | Course / batch management | Native course, batch and subject relationships; separate specialized group trees |
| 12 | Fees and payments | Fee structures, charges, shared student/parent ledger, offline payment preference and guarded test-only online checkout; specialized fees partial |
| 13 | Examinations and assessments | Native assessments, grading, released results, completion and progression; specialized grading partial |
| 14 | Online tests | Timed attempts, objective scoring and manual review; browser acceptance pending |
| 15 | Homework / assignments | Publication, student submissions and grading |
| 16 | Learning management | Coaching curriculum, materials and completion; specialized activities; school subject-wise LMS partial |
| 17 | Communication / notifications | Notices, tenant/role-scoped current-state inbox and persistent read receipts; no durable offline delivery guarantee |
| 18 | Library | Physical titles/loans and authenticated digital PDF catalogue |
| 19 | Transport | Routes and student allocations |
| 20 | Hostel | Rooms, capacity and student allocations |
| 21 | HR / leave / payroll | Leave review, salary plans, payroll preparation/approval/payment recording |
| 22 | Expenses / accounting | Expense lifecycle and cash-period reporting; not a full statutory general ledger |
| 23 | Student and parent portals | Native academic history, timetable, assessment, fee and service views; specialized learner workspace |
| 24 | Certificates / documents | Native draft/issue/revoke lifecycle, protected admission files and academic completion records |
| 25 | Institution website / public profile | Published discovery, institution pages, content and photo management, admission entry |
| 26 | Reports / analytics | Operational and academic reports backed by stored records; no invented dashboard metrics |
| 27 | Security / configuration | Access controls, tenant isolation, permission catalogue, validation and selected audit records |
| 28 | Categories / subcategories | Global discovery taxonomy and separate operational categories |
| 29 | SaaS subscription / feature access | Plans, subscriptions and optional-module access gates; not a complete automated billing service |
| 30 | Forgot / reset password | Expiring hashed one-time action tokens, password reset and session revocation; actual email delivery requires configured SMTP |

## Institution types and academic hierarchy

Fourteen template definitions live in `backend/scripts/hierarchy/catalog.js`. The first five use native academic engines; the other nine use the specialized hierarchy engine with tenant-scoped nodes, applications, assignments and learning activities. Template hierarchy and native database projection are not always identical.

| Type | Academic hierarchy | Engine / known boundary |
|---|---|---|
| Pre-School | Level (Play Group, Nursery, LKG, UKG) → Section | Native class/section engine |
| School | Class → Section → Subject | Native; subjects assigned at class level |
| Coaching Centre | Course → Batch → Subject → Student | Native; subjects linked to course, learners enrolled in batch |
| College | Department → Program → Year → Semester → Class → Subject | Native degree/semester model; separate year and division records incomplete |
| University | Faculty → Department → Program → Course → Semester | Native college engine; dedicated faculty and course-offering relations incomplete |
| Professional Institute | Department → Program → Year → Semester → Subject | Specialized |
| Technical & Vocational | Trade → Course → Year → Semester → Practical Session | Specialized; intake ends at semester, not practical session |
| Skill Development | Skill Program → Course → Training Batch → Module | Specialized |
| Computer & IT | Course → Module → Batch → Practical Lab | Specialized; labs are not admission targets |
| Language Institute | Language → Proficiency Level → Course → Batch | Specialized |
| Arts & Cultural Academy | Art Form → Course → Level → Batch | Specialized |
| Sports Academy | Sport → Age Group → Training Level → Team / Batch | Specialized |
| Research Institute | Research Department → Research Area → Project → Research Scholar | Specialized; private scholar details excluded from public catalogue |
| Distance & Online Learning | Program → Course → Module → Online Class / Study Group | Specialized |

Global templates describe permitted parent-child relationships. Tenant records must not reference other institutions. Native records and historical enrollments remain separate; the seeder does not silently migrate user-created records or activate an existing inactive master type. For the nine specialized types, operational parity (native fee ledger, attendance, grading, guardian links, advanced lab/research processes) remains a development requirement.

## Roles and workspaces

| Workspace / actor | Main responsibility | Access boundary |
|---|---|---|
| Public visitor / applicant | Discover approved institutions and apply | Published content only; submission does not grant access |
| Super Admin | Platform types, institutions, publication, subscriptions | Platform authorization; no implicit override of tenant workflow policies |
| Institute Admin | Own institute, roles, academics, admissions, operations and approvals | Active authorized tenant membership |
| Teacher / instructor | Assigned classes, batches, courses or specialized nodes; review and publish learning work where permitted | Assigned academic scope and permissions; not every student in a tenant |
| Staff / employee | Assigned operational work, own attendance, leave and payroll | Active employee and configured roles/permissions |
| Student / learner | Own enrollment, learning, attendance, fee and result records | Own active or permitted historical records; specialized assigned nodes |
| Parent / guardian | Linked learner records and shared fee ledger | Explicit active guardian links; no broad student directory access |

The database has additional tenant-role values; access to a specific route depends on the implemented policy and assigned permissions, not merely the role label. `backend/src/modules/access/permission-catalogue.js` and route middleware are the authority for the current permission codes.

## Core workflows

```mermaid
flowchart LR
    A[Public institution discovery] --> B[Academic selection and application]
    B --> C[Authorized institutional review]
    C --> D{Approved?}
    D -->|No| E[Rejected or pending review]
    D -->|Yes| F[Enrollment or specialized membership]
    F --> G[Secure account activation and authorization]
    G --> H[Scoped learner workspace]
```

- **Native admission:** validate academic placement against the institution's mode and open session; review an application; create the enrollment with its admission or promotion reference; activate and authorize the account. Guardian links are separate explicit records. Specialized admission uses its own hierarchy application and membership lifecycle.
- **Attendance:** authorized student check-in creates a pending request, not an official attendance mark; assigned reviewer approves/rejects with audit; authorized learners and guardians see the outcome.
- **Fee collection:** student and parent share a single balance; payment-method preference is not payment; an actual confirmed receipt updates the common ledger; full settlement prevents another collection; an open gateway order blocks conflicting changes. Razorpay is guarded for test-only use.
- **Learning and grading:** publish eligible assignments/exams or activities to the assigned audience; grade according to the relevant policy; release results before exposing them; native progression requires valid completed records and approved academic decisions.
- **Notifications:** the server derives alerts from authorized committed records; action-required and read state are separate. Read receipts persist per user, scope and notification key. The open visible portal refreshes periodically. Email/SMS/push, WebSocket delivery, durable event history and escalation scheduling are not included in the current in-app feed.

## Architecture

```text
education-erp/
├── backend/
│   ├── prisma/                  # Schema and append-only migrations
│   ├── scripts/                 # Explicit admin, permission and fixture commands
│   ├── src/
│   │   ├── config/              # Validated environment and Prisma connection
│   │   ├── hosting/             # Private built-web preview and routing policy
│   │   ├── modules/             # Domain routes, controllers, services, repositories and policies
│   │   ├── shared/              # Errors, security, email and file storage
│   │   ├── app.js               # Express composition
│   │   └── server.js            # Loopback development listener
│   └── test/                    # Backend unit/policy and regression tests
├── frontend/
│   ├── public/                  # Public illustrations and static assets
│   ├── src/
│   │   ├── app/                 # Router, auth/health providers and route guards
│   │   ├── api/                 # Shared credentialed API client
│   │   ├── components/          # Shared UI and workspace primitives
│   │   ├── layouts/             # Institute and portal layouts
│   │   ├── features/            # Domain features, including public discovery
│   │   ├── hooks/               # Reusable hooks
│   │   ├── lib/                 # Shared utilities
│   │   ├── styles/              # Global release styles
│   │   ├── main.jsx             # Minimal React entrypoint
│   │   └── styles.css
│   └── test/                    # Frontend policy and source regression tests
├── scripts/                     # Portable setup, testing, repo export, mobile build
├── docs/engineering/            # Operational guides and acceptance criteria
├── .github/workflows/ci.yml       # Reproducible checks against disposable PostgreSQL
├── package.json
└── package-lock.json
```

Feature modules include access and permissions, discovery, institutional setup, academic structures, admissions, students, employee workspaces, attendance, timetable, fees, assessments, LMS, hierarchy, notifications, operations and subscriptions. Authorization is enforced by backend membership, tenant and role checks; frontend navigation is not an authorization boundary. See [Architecture](docs/engineering/ARCHITECTURE.md).

### Feature-level organization

The larger screens are now separated into workspace components, tables, forms and dialogs. For example:

```text
frontend/src/features/admissions/
├── pages/
│   ├── AdmissionManagement.jsx  # Authenticated route entry
│   └── PublicAdmission.jsx      # Native public admission entry
├── components/
│   ├── AdmissionWorkspace.jsx    # Workflow state and API coordination
│   ├── AdmissionDirectory.jsx    # Admission/student/parent register
│   ├── AdmissionDetailsDialog.jsx
│   ├── GuardianDetailsDialog.jsx
│   ├── StudentGuardianPanel.jsx
│   └── NativeAdmissionForm.jsx
└── model/admission-display.js    # Display helpers

backend/src/modules/students/
├── routes.js                    # Compose protected routes
├── routes/
│   ├── directory.js
│   ├── lifecycle.js
│   ├── guardians.js
│   └── membership.js
├── validation.js
└── route-helpers.js
```

The frontend uses real feature-owned `pages`, `components`, `model`, `hooks`, `api`, `styles` and `layouts` directories only where the feature needs them. Library, subscription, reporting and facility components have domain-specific homes. The existing generic operational register remains shared; the 16 original form specifications are defined by the corresponding domains, not duplicated into competing screens.

The six layered backend reference domains are `academics`, `branches`, `discovery`, `notifications`, `student-portal` and `employee-workspace`:

```text
backend/src/modules/academics/
├── routes.js                     # URL, permission and middleware wiring
├── controllers/academic.controller.js
├── services/academic.service.js  # Workflow and transaction orchestration
├── repositories/academic.repository.js # Tenant-scoped persistence
├── validation.js                 # Zod request contracts
└── policy.js                     # Academic reference and dependency rules
```

Other backend domains keep their existing route and policy structure until individually refactored. In the notification domain, the existing feed still contains specialized domain queries; its common source and receipt persistence are extracted. This is intentionally incremental, not a claim that every module is fully decomposed. No migration, reseeding or dependency change is needed for this refactor. See [Architecture](docs/engineering/ARCHITECTURE.md).

## Database relationship overview

The complete source of truth is [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) and its SQL migrations. The diagram below shows selected relationships only; it intentionally omits several optional academic placements, audit records and operational entities. Tenant-scoped relations use explicit institute identity, with composite foreign keys where defined by the schema. Do not infer new relations from this overview.

```mermaid
erDiagram
    InstituteType ||--o{ Institute : classifies
    InstituteType ||--o{ AcademicHierarchyTemplate : defines
    Institute ||--o{ TenantMembership : contains
    User ||--o{ TenantMembership : belongs_to
    TenantMembership ||--o| Employee : staff_profile
    User ||--o| StudentProfile : learner_profile
    User ||--o| GuardianProfile : guardian_profile
    Institute ||--o{ AcademicSession : owns
    Institute ||--o{ StudentEnrollment : owns
    AcademicSession ||--o{ StudentEnrollment : schedules
    StudentProfile ||--o{ StudentEnrollment : enrolls
    AdmissionApplication o|--o| StudentEnrollment : admission_origin
    StudentEnrollment ||--o{ StudentGuardian : links
    GuardianProfile ||--o{ StudentGuardian : linked_guardian
    StudentEnrollment ||--o{ FeeCharge : charged
    FeeCharge ||--o{ FeePayment : settled_by
    Institute ||--o| InstitutionAcademicHierarchy : owns
    AcademicHierarchyTemplate ||--o{ InstitutionAcademicHierarchy : instantiates
    InstitutionAcademicHierarchy ||--o{ AcademicHierarchyNode : contains
    AcademicHierarchyNode o|--o{ AcademicHierarchyNode : parent
    AcademicHierarchyNode ||--o{ HierarchyMembership : assignment
    TenantMembership ||--o{ HierarchyMembership : assigned_member
    AcademicHierarchyNode ||--o{ HierarchyActivity : hosts
    AcademicHierarchyNode ||--o{ HierarchyApplication : receives
    User ||--o{ PortalNotificationRead : reads
```

## API overview

Base path: `/api/v1`. Public reads do not require a tenant login; protected endpoints require the applicable session, tenant membership, role, permission and origin policy. Most resource routes are mounted under `/institutes/:instituteId`; the institution identifier in the URL is checked against authenticated membership. The server uses JSON responses, validated request contracts and structured errors with request IDs. See `backend/src/app.js` for the actual route mounts and each domain's `routes.js` for methods and request contracts. This table is a route-family index, not an exhaustive OpenAPI specification.

| Route family | Purpose |
|---|---|
| `/health/live`, `/health/ready` | Process and database health |
| `/public/taxonomy`, `/public/institutes` | Published types, categories and institution discovery |
| `/public/admissions`, `/public/hierarchy` | Institution-specific admission entry and hierarchy catalogue |
| `/auth` | Session, activation and password recovery |
| `/platform`, `/platform/subscriptions`, `/platform/notifications` | Protected platform administration |
| `/institutes/:instituteId/branches`, `/admin`, `/academics` (within institute prefix) | Tenant configuration and academic management |
| Institute `/admissions`, `/students`, `/activation-invitations`, `/employee-access` | Admissions and user lifecycle |
| Institute `/portal`, `/employee-workspace` | Scoped student/parent and employee views |
| Institute `/attendance`, `/timetable`, `/assessments`, `/academic-completion` | Academic operations |
| Institute `/fees`, `/online-fees` | Fee ledger and test-only checkout |
| Institute `/lms`, `/hierarchy`, `/media` | Learning, specialized academics and protected media |
| Institute `/operations`, `/digital-library`, `/notifications` | Operational services, digital library and inbox |
| `/webhooks/razorpay` | Verified payment-provider callback |

Example read-only diagnostic (PowerShell):

```powershell
Invoke-RestMethod http://localhost:4000/api/v1/health/live
Invoke-RestMethod http://localhost:4000/api/v1/health/ready
```

The first endpoint checks the process; the second checks PostgreSQL connectivity. Never share actual request cookies, connection strings or private student payloads in issue reports.

## Quick start (Windows, macOS, Linux)

Prerequisites: Git, Node.js 22.x, npm, PostgreSQL 18 (local), and access to npm registry. GitHub CLI is optional for publishing; Tailscale is optional for private mobile access. Install these machine dependencies first. No setup command deletes or resets databases.

```sh
# After cloning or entering the existing project root:
npm run setup
```

The setup command creates missing environment files from examples without overwriting existing ones, runs `npm ci`, validates Prisma and generates the client. If installation fails, stop and resolve it. Use `node scripts/setup.mjs --configure-only` to create just the example files. Configure `backend/.env` with your local PostgreSQL URL. Create a new, empty database using pgAdmin or PostgreSQL tools; do not reuse a production database. For a fresh install, then run:

```sh
npm run db:deploy
npm run db:status
npm run db:permissions
npm run dev
```

For an existing project, first back up the database and verify pending migrations on a restored copy. `npm run db:deploy` applies only existing migrations; `npm run db:migrate` is reserved for reviewed schema development, never a deployment shortcut. Do not run `prisma migrate reset`, `db push --force-reset` or truncate any table.

- Web: http://localhost:5173
- API live: http://localhost:4000/api/v1/health/live
- API ready: http://localhost:4000/api/v1/health/ready

Both development listeners bind to loopback. The Vite proxy forwards `/api/v1` to port 4000. Existing frontend `.env` may retain its direct localhost API URL; the mobile build always overrides it with a same-origin path. If backend PORT is changed, update the local proxy or use an explicitly matching local frontend API URL. Keep backend origin and public URL aligned with the browser origin.

### First administrator and fixtures

To provision the first Super Admin, set `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME` and a unique `BOOTSTRAP_ADMIN_PASSWORD` (at least 12 characters) in `backend/.env` temporarily, run `npm run db:admin`, then remove those three values. The command refuses to provision a second Super Admin. Do not use existing personal credentials in fixture accounts.

Fixtures are opt-in, for disposable local databases only. See [Setup](docs/engineering/SETUP.md) for commands and test accounts. `npm run mobile:prepare` uses a separate synthetic-only database and both fixture suites. Existing environments do not need reseeding after the folder refactor.

## Environment configuration

Use the committed templates as the reference. Real environment files are excluded from source exports and must stay local. The frontend build exposes `VITE_` values to the browser; never place secrets there.

| File / variable | Purpose |
|---|---|
| `backend/.env` / `DATABASE_URL` | Local PostgreSQL connection; use the intended database and URL-encoded credentials |
| `NODE_ENV`, `PORT` | Runtime mode and API port (4000 locally) |
| `FRONTEND_ORIGIN`, `APP_PUBLIC_URL` | Exact trusted browser origin and public activation URL |
| `SMTP_*` | Optional email delivery; disabled unless intentionally configured |
| `CLOUDINARY_*` | Optional private/public media provider credentials |
| `PUBLIC_ADMISSION_DOCUMENTS_ENABLED`, `ADMISSION_SCANNER_PATH` | Public document upload opt-in and malware scanning guard |
| `RAZORPAY_*` | Guarded test gateway configuration; never enable live payments in a preview |
| `LMS_STORAGE_PROVIDER`, `LMS_STORAGE_DIR` | Optional protected learning file storage |
| `BOOTSTRAP_ADMIN_*` | Temporary first-platform-admin provisioning only |
| `frontend/.env` / `VITE_API_URL` | Browser API base, normally `/api/v1` |
| `backend/.env.mobile` | Separate synthetic-only mobile preview settings |

## Verification and commands

| Command | Purpose |
|---|---|
| `npm run setup` | Non-destructive workspace installation |
| `npm run dev` | Loopback Express + Vite dev servers |
| `npm run db:validate` | Prisma schema validation |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:status` | Migration status |
| `npm run db:deploy` | Apply existing reviewed migrations |
| `npm run test:all` | All backend and frontend Node test files |
| `npm run build` | Vite optimized production bundle |
| `npm run repo:check` | Allowlist-based source/credential signature check |
| `npm run repo:export -- <new-directory>` | Copy a sanitized source snapshot for a new Git repository |
| `npm run build:mobile` | Build with same-origin API path |
| `npm run mobile:prepare -- --confirm-db=education_erp_test_mobile_01` | Migrate and seed only a dedicated test DB |
| `npm run mobile:serve` | Serve compiled web + API on loopback port 4173 |

CI installs pinned dependencies, validates/generates Prisma, applies migrations on disposable PostgreSQL, runs Node tests, builds the frontend, and checks source files. A CI pass is not a security audit or physical-device test. The pipeline does not deploy or seed live data.

## Private GitHub repository and secure phone testing

Follow [GitHub publishing](docs/engineering/GITHUB.md) to export source without `.env`, backups, reports, uploaded student files or old Git history, review the export, and create a private repository. The exported snapshot is for Git publishing, not a second running app.

Follow [Mobile preview](docs/engineering/MOBILE.md) for a synthetic-only test database, production-mode secure cookies, same-origin API, loopback-only Express listener and a private HTTPS Tailscale Serve URL. Restrict the tailnet to intended test devices. GitHub stores source; it does not host this full-stack app automatically. No public tunnels or router port forwarding are required.

## Troubleshooting and functional acceptance

See [Startup troubleshooting](docs/engineering/STARTUP-TROUBLESHOOTING.md) for server startup, blank-page and API diagnostics. An optimized Vite build can succeed even when a browser module throws at runtime. A previous public layout export referenced an undeclared component; the corrected export and a targeted source regression test are included in the product-readiness update.

Before publishing or declaring release readiness:

1. Run `npm run test:all`, `npm run build`, `npm run repo:check` and `npm run db:status` against the intended local environment.
2. Start both servers, verify live/ready health, open the actual browser homepage and inspect the browser console. Confirm no runtime error and correct institution discovery.
3. Test native and specialized registration, admission review, activation and role-specific workspaces; confirm notifications appear only for authorized recipients and read state survives refresh.
4. Verify academic group separation, guardian access, attendance review, published results, shared fee balance and protected media; include negative cross-tenant and duplicate-request tests.
5. Review staged repository contents and CI results before pushing. Test mobile HTTPS using only the separate synthetic preview database; inspect actual mobile layout, secure session, logout and private-network denial.

### Known limitations and next work

- Complete service/repository decomposition across the remaining larger backend modules is incremental; the six reference domains and split student routes are not a claim of full codebase layering.
- Specialized operational parity and exact College/University faculty/division relationships still require product development.
- End-to-end browser/physical-mobile acceptance, real SMTP and Cloudinary verification, and provider test checkout reconciliation require the configured environment. Automated tests and repository signature scans are not a complete security audit.
- GitHub repository creation/push and CI execution require an authenticated account and successful local acceptance. No public deployment is implied.

## Security and contribution

See [SECURITY.md](SECURITY.md) for data handling, secret management and deployment boundaries; [CONTRIBUTING.md](CONTRIBUTING.md) for feature changes and tests. Keep all student/parent records, credentials, provider keys, backups and test account passwords outside Git. No license has been selected; repository visibility should remain private until the owner decides licensing and confirms source ownership.
