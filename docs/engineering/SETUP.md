# Machine setup (Windows/macOS/Linux)

1. Install Node.js 22.x with npm and Git. Install PostgreSQL 18 (or an approved compatible version). Confirm `node -v`, `npm -v`, `git --version`, and your local PostgreSQL connection. The cross-platform setup script does not install OS packages or require admin rights; npm registry access is necessary.
2. Enter the repository root and run `npm run setup`. Existing environment files are preserved. If npm fails, fix networking or dependencies first; do not delete the lockfile or run forced upgrades.
3. Use pgAdmin or `createdb` with your local Postgres role to create a new empty test database, e.g. `education_erp_test_local_01`. Configure `backend/.env` using local credentials (URL-encode passwords containing special characters). Keep `NODE_ENV=development`, `PORT=4000`, `FRONTEND_ORIGIN=http://localhost:5173`, `APP_PUBLIC_URL=http://localhost:5173`. Disable optional external integrations unless specifically testing them. Use frontend `.env` relative API URL `/api/v1`. Never put secrets in `VITE_` variables.
4. For a new database, run `npm run db:deploy` and `npm run db:status`; then `npm run db:permissions`. For an existing database, verify a restorable backup and test migrations against a restored copy first. Do not reset your original DB.
5. Create the first Super Admin using temporary `BOOTSTRAP_ADMIN_*` values in backend `.env` and `npm run db:admin`; remove the values afterward. Do not reuse personal passwords.
6. Run `npm run test:all`, `npm run build`, then `npm run dev`. Health endpoints should return `up` and `ready`.

## Optional synthetic fixtures

The existing fixture scripts are opt-in, with a DB confirmation guard. In a dedicated local `education_erp_test_local_01` database, set a unique 16–128-character `ERP_FIXTURE_PASSWORD` environment variable in your shell (not Git). PowerShell:

```powershell
$env:ERP_FIXTURE_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Test-only password' -AsSecureString)).Password
try {
  npm.cmd run db:seed:functional -- --apply --confirm-db=education_erp_test_local_01 --publish-test-institutions --repeat-check
  if ($LASTEXITCODE -ne 0) { throw 'Functional fixture seeding failed.' }
  npm.cmd run db:seed:specialized -- --apply --confirm-db=education_erp_test_local_01 --publish-test-institutions --repeat-check
  if ($LASTEXITCODE -ne 0) { throw 'Specialized fixture seeding failed.' }
} finally { Remove-Item Env:ERP_FIXTURE_PASSWORD -ErrorAction SilentlyContinue }
```

On Bash/Zsh, use `read -rs ERP_FIXTURE_PASSWORD; export ERP_FIXTURE_PASSWORD`, run the same npm commands without `.cmd`, stop on errors and `unset ERP_FIXTURE_PASSWORD` afterward. Use the same test password on repeat runs. The functional seeder also establishes the hierarchy/master rows and permissions. Seed dates reflect the original fixture scenario (2026–27); when testing at other dates, inspect session validity. Test accounts follow `admin.school@hierarchy.example.test`, `student1.school@hierarchy.example.test`, `teacher.school@hierarchy.example.test` etc. Parent accounts are available for the five native types. Verify actual seed reports and publication. Do not seed production or rerun just to get notifications.
