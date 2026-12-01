import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {revealSidebarSelection,toggleSidebarGroup,restoreSidebarPosition} from '../src/app/routing/route-scroll.js';
const source=path=>readFileSync(new URL(path,import.meta.url),'utf8');
test('sidebar dropdown expansion does not retrigger active-route scrolling',()=>{
 const hook=source('../src/app/routing/RouteScroll.jsx'),shell=source('../src/layouts/InstituteShell.jsx');
 assert.match(hook,/revealSidebarSelection\(navRef.current\);},\[navRef,workspace,active\]/);
 assert.match(shell,/useSidebarPosition\(navRef,`institute:\$\{instituteId\}`,active\)/);
 assert.match(shell,/type="button" className="edu-ws-service-toggle"/);
 assert.ok(shell.includes('to={`${root}/operations?module=${key}`}'));
});
test('route navigation reveals visible selected link but leaves hidden or visible-in-viewport link alone',()=>{
 const nav={scrollTop:300, getBoundingClientRect:()=>({top:0,bottom:200})};
 const selected={getClientRects:()=>[{}],getBoundingClientRect:()=>({top:210,bottom:240})};
 nav.querySelector=()=>selected;revealSidebarSelection(nav);assert.equal(nav.scrollTop,348);
 selected.getBoundingClientRect=()=>({top:20,bottom:40});revealSidebarSelection(nav);assert.equal(nav.scrollTop,348);
 selected.getClientRects=()=>[];selected.getBoundingClientRect=()=>({top:-200,bottom:-180});revealSidebarSelection(nav);assert.equal(nav.scrollTop,348);
});

test('opening another dropdown does not collapse existing groups and closing one keeps others',()=>{
 assert.deepEqual(toggleSidebarGroup(['library'],'communication'),['library','communication']);
 assert.deepEqual(toggleSidebarGroup(['library','communication'],'library'),['communication']);
});
test('dropdown scroll restoration keeps the position except when the available range shrinks',()=>{
 const nav={scrollTop:0,scrollHeight:1400,clientHeight:500};
 restoreSidebarPosition(nav,600);assert.equal(nav.scrollTop,600);
 nav.scrollHeight=800;restoreSidebarPosition(nav,600);assert.equal(nav.scrollTop,300);
 restoreSidebarPosition(nav,NaN);assert.equal(nav.scrollTop,300);
});
