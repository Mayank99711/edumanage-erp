import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source=relative=>readFileSync(new URL('../src/'+relative,import.meta.url),'utf8');

test('large admission, academic and institute-admin entry points delegate to separate workspaces and dialogs',()=>{
  const cases=[
    ['admissions/pages/AdmissionManagement.jsx','AdmissionWorkspace','admissions/components/AdmissionWorkspace.jsx',['AdmissionDirectory','AdmissionDetailsDialog','GuardianDetailsDialog']],
    ['academics/pages/AcademicManagement.jsx','AcademicWorkspace','academics/components/AcademicWorkspace.jsx',['AcademicRecordTable','AcademicEditorDialog','AcademicArchiveDialog']],
    ['institute-admin/pages/InstituteAdminDashboard.jsx','AdminWorkspace','institute-admin/components/AdminWorkspace.jsx',['AdminRecordTable','AdminEditorDialog','EmployeeAccessDialog']]
  ];
  for(const [entry,workspace,file,parts] of cases){
    const text=source('features/'+entry);assert.ok(text.split('\n').length<40,entry);assert.ok(text.includes('<'+workspace+' '));
    const body=source('features/'+file);for(const part of parts)assert.ok(body.includes('<'+part+' '),part);
  }
});

test('shared discovery consumers use the reusable hook and card/result components rather than statically loading the lazy route',()=>{
  const consumers=['public/pages/Home.jsx','public/pages/InstitutionWebsite.jsx','public/components/InstitutionSection.jsx','public/pages/PublicPages.jsx','hierarchy/components/PublicHierarchy.jsx','hierarchy/pages/SpecializedApplication.jsx'];
  for(const file of consumers){const text=source('features/'+file);assert.ok(text.includes('hooks/usePublic.js'),file);assert.ok(!/from\s+['"][^'"]*\/Discovery['"]/.test(text),file);}
  assert.ok(source('app/App.jsx').includes('import("../features/public/pages/Discovery")'));
});
