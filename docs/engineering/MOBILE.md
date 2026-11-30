# Private HTTPS mobile acceptance

Use a physical phone plus the computer running the ERP. The GitHub repository alone does not host a running full-stack service. Do not expose the existing real database or run Vite with `--host 0.0.0.0`. Do not use a public tunnel, Tailscale Funnel, or router forwarding. Choose either Tailscale (default) or the same-Wi-Fi LAN HTTPS mode documented in [MOBILE-LAN.md](MOBILE-LAN.md). For Tailscale, install it on your computer and phone, sign in to an authorized private tailnet, enable MagicDNS and HTTPS certificates, and restrict access with tailnet access controls. Check plan eligibility. LAN mode requires a locally trusted TLS certificate and an explicitly allowed phone IP; no Tailscale installation is required.

## Prepare a separate test database

1. Stop old mobile preview processes. Create a fresh PostgreSQL database `education_erp_test_mobile_01` (local only) with pgAdmin or `createdb`. Do not clone a database containing real student/guardian information.
2. Run `node scripts/setup.mjs --configure-only` if environment templates have not been generated. For Tailscale, copy/configure `backend/.env.mobile` with `ERP_MOBILE_ACCESS=tailscale`, the exact `https://<device>.<tailnet>.ts.net` origin, local synthetic database URL and `ERP_MOBILE_SYNTHETIC_ONLY=YES` only after verifying that it contains synthetic data. Do not commit this file. To discover the URL, use `tailscale status` or temporarily start Serve with `tailscale serve 4173`, then stop it with Ctrl+C while preparing the app. The preview checks the exact database name and schema on startup.
3. Run `npm run setup` if dependencies are not installed. Prepare the mobile test database using a separate 16+ character test password:

```powershell
$env:ERP_FIXTURE_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Mobile test-only password' -AsSecureString)).Password
try {
  npm.cmd run mobile:prepare -- --confirm-db=education_erp_test_mobile_01
  if ($LASTEXITCODE -ne 0) { throw 'Mobile DB preparation failed.' }
} finally { Remove-Item Env:ERP_FIXTURE_PASSWORD -ErrorAction SilentlyContinue }
npm.cmd run build:mobile
```

For Bash/Zsh export a password using `read -rs ERP_FIXTURE_PASSWORD; export ERP_FIXTURE_PASSWORD`, run equivalent npm commands, and unset the variable afterward. This preparation applies migrations and seeds both native and specialized fixtures **only** to the explicitly confirmed test database. It does not change `backend/.env` or seed the original database. The password is separate from personal accounts. Repeat with the same password if needed.

## Serve over HTTPS (Tailscale)

For same-Wi-Fi HTTPS without Tailscale, follow [MOBILE-LAN.md](MOBILE-LAN.md) instead.

Terminal 1: `npm run mobile:serve` (serves built frontend and API on `127.0.0.1:4173` with production-mode Secure cookies, same-origin API and external providers disabled). Terminal 2: `tailscale serve 4173` (foreground private HTTPS). Check the printed URL exactly matches `ERP_MOBILE_ORIGIN`. Open that URL on your phone while connected to Tailscale. Do not use a browser certificate-warning bypass. A regular Wi-Fi HTTP IP address is not a secure login test. The preview is rate-limited and not intended for load or public production use.

## Acceptance checklist

| ID | Actual test on phone | Expected |
|---|---|---|
| MOB-01 | Open HTTPS URL, inspect certificate/security status | Valid TLS, no mixed-content warnings; no use of laptop `localhost` API from phone |
| MOB-02 | Portrait 360–430 px and landscape | No unintended horizontal overflow; nav, forms, buttons and sidebar usable |
| MOB-03 | Login with a synthetic admin/student | Login succeeds; protected pages render; cookie HttpOnly, Secure, SameSite=Lax (verify in connected browser devtools/desktop session) |
| MOB-04 | Refresh deep link and navigate modules | SPA route remains usable; module content opens at top |
| MOB-05 | Submit synthetic admission and view admin notification | Authorized admin receives action-required alert after successful polling |
| MOB-06 | Logout, revisit protected route | Auth required; no private data from cached API response |
| MOB-07 | Access second institution's protected URL/API with first institution account | Server refuses access (401/403 or scoped 404); no cross-tenant data |
| MOB-08 | Request an unknown API URL and a hidden configuration path | API 404, no config content or private files |
| MOB-09 | Disconnect Tailscale or Wi-Fi / use unauthorized device | Private preview inaccessible; no public Funnel configuration |
| MOB-10 | Verify actual phone network and backend port binding | HTTPS single origin; PostgreSQL and upstream HTTP ports not publicly exposed |

Report device/browser, URL origin (redact if desired), expected vs actual, and any screenshots with synthetic records only. Desktop device emulation is useful but not equivalent to physical device testing. CI and automated policy tests do not establish live TLS, browser usability, or overall security.

Stop Tailscale Serve with Ctrl+C, then stop the mobile preview. Confirm `tailscale serve status` has no unintended sharing configuration. Keep the test database separate; do not delete the existing ERP database.

Official documentation: https://tailscale.com/docs/use-cases/application-testing/share-local-dev-server-with-team and https://tailscale.com/docs/reference/tailscale-cli/serve.
