# Same-Wi-Fi private HTTPS mobile preview (Windows)

This opt-in mode needs no Tailscale, cloud service or additional npm package. It uses the existing compiled frontend and Express API over one HTTPS origin. It binds only the selected private IPv4 address and allows HTTP requests only from the explicitly configured phone or laptop IPv4 with the expected Host. IP filtering is an extra guard, not device cryptographic authentication. Use a trusted personal Wi-Fi network only, never public/guest Wi-Fi, router forwarding or a public tunnel. The default Tailscale workflow remains available.

## 1. Confirm network and separate data

Connect the phone and laptop to the same trusted Wi-Fi. Find the laptop address with `ipconfig`, and the phone IPv4 in its Wi-Fi network details. They must be distinct private addresses; in a typical home /24 network they share the first three octets. Check the Windows network profile with `Get-NetConnectionProfile`. Use a Private profile on a trusted network. Do not disable the firewall.

In pgAdmin, create a fresh empty local database named `education_erp_test_mobile_01`. Prefer a dedicated local PostgreSQL role owning only this test database. Do not clone real student/guardian data. Stop existing mobile previews. Keep normal `backend/.env` intact. Edit only `backend/.env.mobile`:

```dotenv
ERP_MOBILE_ACCESS=lan
ERP_MOBILE_ORIGIN=https://192.168.1.9:4173
ERP_MOBILE_LAN_CLIENT_IP=192.168.1.10
ERP_MOBILE_DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/education_erp_test_mobile_01?schema=public
ERP_MOBILE_SYNTHETIC_ONLY=YES
```

The IPs are examples; substitute the actual addresses. Use the correct URL-encoded PostgreSQL credentials locally; never paste them into chat or Git. If either IP changes, update the configuration, firewall and (for laptop IP changes) TLS certificate. Confirm synthetic data only before setting `YES`.

## 2. Prepare the isolated database and build

Run from project root using Windows PowerShell:

```powershell
$env:ERP_FIXTURE_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Mobile test-only password (16+ characters)' -AsSecureString)).Password
try {
    npm.cmd run mobile:prepare -- --confirm-db=education_erp_test_mobile_01
    if ($LASTEXITCODE -ne 0) { throw 'Mobile preparation failed.' }
} finally {
    Remove-Item Env:ERP_FIXTURE_PASSWORD -ErrorAction SilentlyContinue
}
npm.cmd run build:mobile
if ($LASTEXITCODE -ne 0) { throw 'Mobile build failed.' }
```

The preparation applies migrations and inserts synthetic fixtures in the explicitly confirmed separate database, not the normal ERP database. The preview disables external payments, email and private cloud storage; those live integrations are not validated by this mode.

## 3. Create a temporary private TLS certificate

Use Windows' built-in PKI PowerShell commands in a dedicated terminal. Generate a unique, short-lived test CA and IP-SAN server certificate. The CA private key stays nonexportable in the current user's certificate store. Only the public `.cer` is transferred to the phone. Store the password-protected server PFX outside the repository. These commands have been reviewed against Microsoft documentation but require verification on your Windows machine.

```powershell
$ErrorActionPreference = 'Stop'
$ip = '192.168.1.9' # Replace with current laptop Wi-Fi IPv4
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$dir = Join-Path $env:LOCALAPPDATA "EduManage\LAN-TLS-$stamp"
New-Item -ItemType Directory -Path $dir -ErrorAction Stop | Out-Null
$store = 'Cert:\CurrentUser\My'
$root = New-SelfSignedCertificate -Type Custom `
    -Subject "CN=EduManage LAN Test CA $stamp" `
    -CertStoreLocation $store -KeyAlgorithm RSA -KeyLength 2048 `
    -HashAlgorithm SHA256 -KeyUsage CertSign,CRLSign `
    -KeyExportPolicy NonExportable -NotAfter (Get-Date).AddDays(7) `
    -TextExtension @('2.5.29.19={critical}{text}CA=1&pathlength=0')
$leaf = New-SelfSignedCertificate -Type Custom `
    -Subject "CN=$ip" -Signer $root -CertStoreLocation $store `
    -KeyAlgorithm RSA -KeyLength 2048 -HashAlgorithm SHA256 `
    -KeyUsage DigitalSignature,KeyEncipherment -KeyExportPolicy Exportable `
    -NotAfter (Get-Date).AddDays(2) `
    -TextExtension @("2.5.29.17={text}IPAddress=$ip", '2.5.29.37={text}1.3.6.1.5.5.7.3.1')
$rootFile = Join-Path $dir 'edumanage-lan-ca.cer'
$pfx = Join-Path $dir 'edumanage-lan-server.pfx'
Export-Certificate -Cert $root -FilePath $rootFile | Out-Null
$password = Read-Host 'New temporary server PFX password' -AsSecureString
Export-PfxCertificate -Cert $leaf -FilePath $pfx -Password $password `
    -ChainOption EndEntityCertOnly -CryptoAlgorithmOption AES256_SHA256 | Out-Null
$env:ERP_MOBILE_TLS_PFX_PATH = $pfx
$env:ERP_MOBILE_TLS_PFX_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
Write-Host "Public CA: $rootFile"
Write-Host "CA thumbprint: $($root.Thumbprint)"
Write-Host "Server thumbprint: $($leaf.Thumbprint)"
Get-FileHash -Algorithm SHA256 -LiteralPath $rootFile
```

Save the thumbprints and directory path for cleanup. Keep this terminal open. To trust the test CA on the laptop for testing, import only its public certificate using `Import-Certificate -FilePath $rootFile -CertStoreLocation Cert:\CurrentUser\Root`, review the Windows trust prompt and verify the thumbprint. On a personally controlled phone transfer only `edumanage-lan-ca.cer` via a trusted direct method and verify its fingerprint. On Android find Settings > Security / Encryption & credentials > Install a certificate > CA certificate (labels vary); on iOS install the certificate/profile and enable full trust for this exact root under Settings > General > About > Certificate Trust Settings. Do not import unrelated certificates, the server PFX or private key. A locally installed CA grants broad trust on that device until removed, so remove it immediately after testing. If a managed device does not allow this, use the Tailscale approach or an approved certificate solution; never bypass warnings. This mode does not create a production certificate.

## 4. Start the preview

In the same terminal (with the TLS variables set), run:

```powershell
try {
    npm.cmd run mobile:serve
} finally {
    Remove-Item Env:ERP_MOBILE_TLS_PFX_PASSWORD,Env:ERP_MOBILE_TLS_PFX_PATH -ErrorAction SilentlyContinue
}
```

If Windows firewall blocks access, an administrator can create a narrow, temporary inbound rule for the exact laptop IP, port and phone IP on a Private network. Do not accept an unrestricted Node.js inbound rule. Use the actual IPs:

```powershell
New-NetFirewallRule -DisplayName 'EduManage LAN Preview 4173' -Direction Inbound `
  -Action Allow -Protocol TCP -LocalAddress 192.168.1.9 -LocalPort 4173 `
  -RemoteAddress 192.168.1.10 -Profile Private
```

The app checks both the socket IP and exact HTTP Host. Open the printed HTTPS URL, e.g. `https://192.168.1.9:4173`, on the phone. A trusted certificate and no TLS warning are prerequisites before entering even synthetic login details. Check the `/api/v1/health/live` endpoint over the same origin. Do not expose Vite or PostgreSQL. If connectivity fails, check Wi-Fi client isolation, IP changes, Windows firewall and certificate trust instead of disabling safeguards.

## 5. Acceptance and cleanup

Follow MOB-01 through MOB-10 in [MOBILE.md](MOBILE.md); replace Tailscale-specific checks with the LAN equivalent. Verify a third device is refused (TLS validation may occur first; the application should return 403 for a request from an unlisted IP). Use synthetic accounts only, no real payments or emails. The laptop must stay running. CI tests do not establish physical phone connectivity, Windows certificate generation, browser trust or end-to-end workflow acceptance.

When finished, stop the preview (Ctrl+C). Remove the temporary firewall rule if you created it, remove the exact test CA from the phone's trusted certificates/profiles, and remove the corresponding root and leaf certificate entries from your Windows current-user stores. From the original certificate-generation shell, after confirming the thumbprints and directory are the generated test items:

```powershell
# Firewall rule removal needs administrator privileges if the rule was created.
# Remove-NetFirewallRule -DisplayName 'EduManage LAN Preview 4173'
Remove-Item -LiteralPath "Cert:\CurrentUser\Root\$($root.Thumbprint)" -ErrorAction SilentlyContinue
Remove-Item -LiteralPath "Cert:\CurrentUser\My\$($leaf.Thumbprint)" -DeleteKey
Remove-Item -LiteralPath "Cert:\CurrentUser\My\$($root.Thumbprint)" -DeleteKey
Remove-Item -LiteralPath $pfx,$rootFile
Remove-Item Env:ERP_MOBILE_TLS_PFX_PASSWORD,Env:ERP_MOBILE_TLS_PFX_PATH -ErrorAction SilentlyContinue
```

If you reopened PowerShell, use the saved exact paths and thumbprints instead of unset variables. Keep the isolated test database; do not delete the existing ERP database. Do not commit populated env files or certificates.

Official reference: https://learn.microsoft.com/en-us/powershell/module/pki/new-selfsignedcertificate ; https://support.apple.com/en-us/102390 ; https://support.google.com/pixelphone/answer/2844832 .
