import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = file => readFileSync(new URL(file,import.meta.url),'utf8');
test('inactive academic records have an Activate action but sessions cannot be reopened',()=>{
 const table=source('../src/features/academics/components/AcademicRecordTable.jsx');
 assert.match(table,/record\.active\s*\?/);
 assert.match(table,/tab !== "academic-sessions" && !record\.closed\s*\?\s*\(/);
 assert.match(table,/disabled=\{saving \|\| restricted\}/);
 assert.match(table,/>Activate<\/button>/);
 assert.match(table,/setConfirmation\(record\)/);
});
test('activation uses the confirmation dialog, dedicated POST and refresh, preserving close and deactivate',()=>{
 const workspace=source('../src/features/academics/components/AcademicWorkspace.jsx');
 const dialog=source('../src/features/academics/components/AcademicArchiveDialog.jsx');
 assert.match(workspace,/else if \(activating\) await api\.post\(`\$\{url\}\/activate`\)/);
 assert.match(workspace,/if \(closing\) await api\.post\(`\$\{url\}\/close`\)/);
 assert.match(workspace,/else await api\.delete\(url\)/);
 assert.match(workspace,/changeRecordStatus=\{changeRecordStatus\}/);
 assert.match(workspace,/setNotice\(`\$\{record\.name\} \$\{closing \? "closed" : activating \? "activated" : "deactivated"\} successfully\.`\);\s*refresh\(\)/);
 assert.match(dialog,/if\(!saving\)changeRecordStatus\(confirmation\)/);
 assert.match(dialog,/modalError && <p role="alert"/);
});
test('activation route uses existing authentication, tenant, admin and update permission guards',()=>{
 const routes=source('../../backend/src/modules/academics/routes.js');
 const controller=source('../../backend/src/modules/academics/controllers/academic.controller.js');
 assert.match(routes,/router\.use\(requireAuth\(db\)\)/);
 assert.match(routes,/router\.use\(requireTenantMembership\(db\)\)/);
 assert.match(routes,/router\.use\(requireTenantRole\("INSTITUTE_ADMIN"\)\)/);
 assert.match(routes,/if \(resource !== 'academic-sessions'\) \{\s*router\.post\(`\$\{path\}\/:id\/activate`, requirePermission\(db, `\$\{permission\}\.update`\), wrap\(handlers\.activate\)\)/);
 assert.match(controller,/service\.activate\(context\(req\), resource, config, parse\(id, req\.params\.id\)\)/);
});
