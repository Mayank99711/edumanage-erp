# Local Razorpay test checkout

Normal ERP data is deliberately isolated from simulated payments. This workflow is for synthetic test data only, not real fees or production checkout. The existing payment policy continues to reject production, live keys, remote databases and the ordinary ERP database. Never remove these guards merely to enable the button.

## First-time configuration (Windows)

1. From the repository root with dependencies installed, run `npm.cmd run razorpay:init`. This creates ignored `backend/.env.razorpay` once using the local PostgreSQL connection information from `backend/.env` but changing the target database to `education_erp_rzp_verify_local_01`. It never edits the original environment file or database. If the local profile already exists, it is preserved. Use an isolated local PostgreSQL role where possible.
2. In pgAdmin, create a **new empty** database named `education_erp_rzp_verify_local_01`, owned by the local role in the preview profile. If that name already exists, verify that it is a dedicated synthetic-only database before using it. Do not copy real data from another database.
3. In your authorized Razorpay dashboard, switch to Test Mode and obtain the test Key ID and Key Secret. Open `backend/.env.razorpay` locally and fill those values, then set `RAZORPAY_SYNTHETIC_ONLY=YES` after confirming the separate database contains synthetic data only. The reserved test-school UUID is prefilled. Do not share keys or put them in frontend variables, commits or screenshots. Do not use live keys.
4. Prepare the test database once with a separate fixture-only password (16-128 characters). This deploys existing migrations and seeds native test fixtures only in the confirmed database:

```powershell
$env:ERP_FIXTURE_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'New Razorpay fixture-only password' -AsSecureString)).Password
try {
    npm.cmd run razorpay:prepare -- --confirm-db=education_erp_rzp_verify_local_01
    if ($LASTEXITCODE -ne 0) { throw 'Razorpay preparation failed.' }
} finally {
    Remove-Item Env:ERP_FIXTURE_PASSWORD -ErrorAction SilentlyContinue
}
```

Do not reseed after modifying fixture records. If preparation was interrupted, resolve errors before continuing; a repeat uses the original fixture password and must not overwrite data.

## Run and verify

Stop any ordinary dev server using Ctrl+C first. Use:

```powershell
npm.cmd run razorpay:check
npm.cmd run razorpay:dev
```

The check verifies the actual database identity, authorized synthetic fixture/fee existence and test API authentication with a read-only request. It does not create an order or prove payment settlement. The dev launcher also checks test API authentication before startup. It uses the same localhost frontend/backend ports as normal development but the separate database. It forces external email and cloud storage off and does not expose the app beyond localhost. The preview does not configure inbound webhooks; use checkout verification or Check payment status to reconcile captured test payments.

Open http://localhost:5173 and sign in afresh as `student1.school@hierarchy.example.test` with the password from preparation. Use Horizon Valley School (Test). In Fees & payments select an outstanding installment, choose Razorpay online, save the method and click Pay online (test). Use only provider-documented TEST payment details. Verify the exact captured amount, one TEST-RCT receipt, updated balance, and parent/admin views. Also test dismissal, failure, repeated status checks and blocked duplicate collection. Never use personal payment credentials. The provider API check is not a substitute for these browser acceptance tests.

Stop preview and run `npm.cmd run dev` to return to the original development workflow. Original ERP data is not copied into or mutated by the test preview. Keep `.env.razorpay` ignored. No migrations are added by this patch; existing migrations are deployed only to the isolated database by preparation. Production collection requires separate approved design, live account onboarding and security/settlement/reconciliation validation.

## Five native QA institutions (optional)

In the existing ignored `backend/.env.razorpay`, set `RAZORPAY_TEST_SCOPE=NATIVE_FIXTURES` once. Keep the reserved school anchor, test keys, consent and dedicated database unchanged. No database preparation is needed if the original five fixtures were already prepared. `razorpay:check` and `razorpay:dev` verify all five reserved synthetic institutions (pre-school, school, coaching centre, college and university) and their fee records. The single-school setting remains the default for older profiles. No arbitrary or real institution becomes eligible, and all payer scope, captured-payment, receipt and duplicate-payment checks still apply. The nine specialized academic types do not gain a fee engine from this change.

For additional specialized academic QA fixtures only, use the same original synthetic password and run `npm.cmd run razorpay:seed:specialized -- --confirm-db=education_erp_rzp_verify_local_01` with `ERP_FIXTURE_PASSWORD` set temporarily. This wraps the existing guarded specialized seeder and does not reseed the five native institutions. It refuses incompatible or incomplete published fixture identities rather than overwriting them. If a fixture has been manually modified, do not reset it; investigate the reported conflict.

The reserved school accounts include admin.school, teacher.school, staff.school, student1.school, student2.school and parent.school at hierarchy.example.test. The native functional seed contains branches, roles, teachers, students, guardian relationships, academic structures, attendance, lessons, fees, assessments, library loans, notices, transport, hostel, payroll, expenses, certificates and public website text. Availability depends on institution type; not all workflows or attachments are prepopulated. Dates are fixed in the fixture plan (November/December 2026), so widen date filters when needed. Never copy those direct-write seed records into a real or unknown tenant.

If keys expire, `npm.cmd run qa:dev` opens the same five populated synthetic institutions in the same dedicated database with online payments explicitly disabled, without requiring valid Razorpay credentials. Stop that server before starting `razorpay:dev`. The specialized seeder also does not require valid gateway authentication.

## All eligible synthetic fee tenants

Run `npm.cmd run razorpay:enable-all` once (or set `RAZORPAY_TEST_SCOPE=ALL_SYNTHETIC` in the ignored local profile) to enable online test checkout for any eligible, authenticated tenant inside the exact dedicated synthetic-only preview database, including new synthetic schools created there. Native baseline fixture checks still run at startup; fee ownership, authorization, signature and captured-payment reconciliation still apply. This option disables inbound webhooks; use checkout verification or Check payment status. It does not copy or enable payments for the normal ERP database, add missing specialized fee capabilities, or configure live merchant accounts. Test credentials may expire; use a current matching pair and rerun `razorpay:check`.
