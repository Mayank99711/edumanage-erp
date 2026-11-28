# Local startup and blank-page troubleshooting

Run commands from the existing EduManage project root. Never reset the database or reseed to fix a frontend rendering error.

## 1. Run the development processes

```powershell
npm.cmd run dev
```

Keep this terminal open. The expected listeners are Vite on `127.0.0.1:5173` and Express on `127.0.0.1:4000`. The root command uses `concurrently -k`, so a process failure can stop the other server. For diagnosis, run the following in **two separate terminals**:

```powershell
npm.cmd run dev -w backend
```

```powershell
npm.cmd run dev -w frontend
```

Use the printed localhost address. If port 5173 or 4000 is already in use, identify the owning process rather than killing an unknown service. On Windows, `Get-NetTCPConnection -LocalPort 5173,4000 -State Listen -ErrorAction SilentlyContinue` lists listeners.

## 2. Separate HTTP, API, database and rendering issues

In a third terminal:

```powershell
Invoke-WebRequest http://localhost:5173 -UseBasicParsing | Select-Object StatusCode
Invoke-RestMethod http://localhost:4000/api/v1/health/live
Invoke-RestMethod http://localhost:4000/api/v1/health/ready
```

- Connection refused: check the dev-server process and printed port.
- Live succeeds but ready returns 503: verify the PostgreSQL service and intended backend connection locally. Do not publish the connection string.
- Frontend HTTP 200 but blank screen: use Chrome DevTools Console and Network, hard-refresh, and inspect the first runtime error or failed module request.
- Public discovery requests fail: check API URL, Vite proxy, exact origin configuration, and the ready endpoint. Do not weaken CORS, origin checks or cookie security.

## 3. Known public layout regression

`frontend/src/features/public/layouts/PublicLayout.jsx` declares `export function PublicLayout()`. A stale `export default Layout;` evaluates an undeclared identifier and can break the entire application before a React error boundary mounts. The correct final line is `export default PublicLayout;`. Do not rename the component or change routes as a workaround. After editing, restart the dev server and hard-refresh the browser. A source-level regression test is in `frontend/test/public-layout-startup.test.js`; a browser smoke check is still required.

## 4. Evidence for next support step

Share the first error line from the backend or frontend terminal, the HTTP status results above, and the first DevTools Console error if the page is blank. Redact credentials, cookies, private URLs containing tokens and student data. Do not run `prisma migrate reset`, uninstall packages, remove the lockfile, or replace the existing app/database to troubleshoot this symptom.
