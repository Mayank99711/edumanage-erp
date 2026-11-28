# Publish a new private GitHub repository

The current project is the working source. Export a clean source snapshot to a new sibling folder, so you do not accidentally push old history, local credentials, database files, uploads or reports. The export is for version control, not a new database or application. The script copies an explicit source allowlist and performs a limited secret-signature scan. Review code, assets (including sample images), and files before publishing. Verify that you are authorized to publish the code. Do not use a public repo by default.

Windows PowerShell, from the current project root:

```powershell
npm.cmd run repo:check
if ($LASTEXITCODE -ne 0) { throw 'Source review required.' }
$export = Join-Path (Split-Path -Parent (Get-Location).Path) 'edumanage-github-source'
npm.cmd run repo:export -- "$export"
if ($LASTEXITCODE -ne 0) { throw 'Export failed.' }
Set-Location $export
git init -b main
git add --all
npm.cmd run repo:check -- --staged
if ($LASTEXITCODE -ne 0) { throw 'Staged source review required.' }
git diff --cached --check
git diff --cached --stat
git status --short
```

Check the staged file list and inspect source/asset changes. Configure your Git name and email if Git asks (use your preferred verified/noreply address); do not publish personal details inadvertently. Only after manual review:

```powershell
git commit -m "Initial EduManage ERP source and engineering setup"
gh auth login
gh auth status
gh repo create edumanage-erp --private --source=. --remote=origin --push
gh repo view --json nameWithOwner,visibility,url
```

Install GitHub CLI if `gh` is not available. On macOS/Linux use `npm` instead of `npm.cmd` and an absolute new sibling directory. These commands create a **new private** repository under the authenticated account; pick a different name if it already exists. Do not overwrite or force-push an existing remote. Never share a GitHub token in chat. If `gh` creation fails, inspect the error and remote status before retrying. The exported Git history is independent of your existing project history. After push, use the repository clone as the future working copy or intentionally align your existing project with that repository after backing up local source. Do not copy `.env` into Git; configure it locally. GitHub Actions run checks but do not automatically deploy a Node/PostgreSQL app.
