import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {createApp} from '../src/app.js';
test('built preview serves deep links and assets but never intercepts API or dotfiles',async()=>{
 const root=mkdtempSync(join(tmpdir(),'erp-web-'));mkdirSync(join(root,'assets'));writeFileSync(join(root,'index.html'),'<html>preview</html>');writeFileSync(join(root,'assets','app.js'),'console.log("preview")');writeFileSync(join(root,'.env'),'not public');
 const app=createApp({db:{},origin:'https://device.example.ts.net',webRoot:root});const server=app.listen(0,'127.0.0.1');await once(server,'listening');const url='http://127.0.0.1:'+server.address().port;
 try{const page=await fetch(url+'/portal/123',{headers:{accept:'text/html'}});assert.equal(page.status,200);assert.match(await page.text(),/preview/);assert.equal(page.headers.get('cache-control'),'no-store');assert.match(page.headers.get('content-security-policy'),/object-src 'none'/);const live=await fetch(url+'/api/v1/health/live');assert.equal(live.status,200);assert.equal((await live.json()).data.status,'up');for(const route of ['/api/v1/not-real','/.env','/assets/missing.js']){const response=await fetch(url+route);assert.equal(response.status,404);assert.doesNotMatch(await response.text(),/not public|<html>preview/);}}finally{await new Promise(r=>server.close(r));rmSync(root,{recursive:true,force:true});}
});
