import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
test('institution website selects the matching native or specialized admission route',()=>{
 const website=source('../src/features/public/pages/InstitutionWebsite.jsx');
 const routes=source('../src/app/App.jsx');
 assert.ok(routes.includes('path="institute/:slug/admissions/apply"'));
 assert.ok(routes.includes('path="institute/:slug/specialized-apply"'));
 assert.match(website, /to\s*=\s*\{\s*base\s*\+\s*\(\s*i\.specializedAcademics\s*\?\s*(['"])\/specialized-apply\1\s*:\s*(['"])\/admissions\/apply\2\s*\)\s*\}\s*>\s*Student registration\b/);
 assert.ok(website.includes('iw-mobile-register'));
});
test('academic and admissions pages both link to registration',()=>{
 const section=source('../src/features/public/components/InstitutionSection.jsx');
 assert.ok(section.includes("to={base+'/admissions/apply'}>Student registration"));
 assert.ok(section.includes("to={base+(i.specializedAcademics?'/specialized-apply':'/admissions/apply')}>Student registration \u2014 apply now"));
 assert.ok(section.includes('i.specializedAcademics?<PublicHierarchy slug={slug} base={base}/>:<Programs slug={slug} base={base}/>'));
});

test('direct admission URL dispatches specialized institutions to their actual form',()=>{const routes=source('../src/app/App.jsx');const form=source('../src/features/hierarchy/components/PublicHierarchy.jsx');assert.ok(routes.includes('default: module.AdmissionEntry'));assert.ok(form.includes("i.specializedAcademics?<Navigate replace to={'/institute/'+encodeURIComponent(slug)+'/specialized-apply'}/>:<NativeAdmission/>"));});
