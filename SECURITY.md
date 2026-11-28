# Security and data handling

- Never commit `.env`, populated mobile configuration, private keys, DB dumps, uploads, user reports or personal data. Use the source export, review the Git index, and rotate any credentials ever exposed in earlier history. The signature scanner is a limited safeguard, not proof of absence of secrets.
- Keep dev services on loopback. For remote testing, use the private HTTPS workflow with only synthetic fixtures and restricted Tailscale device access. Never enable Funnel or forward PostgreSQL, Vite or API ports publicly.
- Backend authentication uses HTTP-only session cookies, SameSite=Lax, Secure in production; origin checks protect state-changing private API requests. Use HTTPS and exact origin in non-local environments. Tenant memberships and permissions are enforced server-side.
- Mobile preview disables SMTP, Razorpay and configured cloud credentials. The preview's synthetic database name/identity guard and explicit consent do not inspect all record contents: the operator must ensure no real data is copied in. No provider secrets in VITE_ variables; those values become public in JS bundles.
- Before real deployment: establish secret storage, HTTPS reverse proxy, access policies, backups/restoration, monitoring, dependency scanning, data protection and regulatory review, penetration testing, and complete operational acceptance. The private preview is not an internet-ready production deployment.
- Report vulnerabilities privately to the repository owner. Do not open public issues containing credentials, reproduction data or student details.
