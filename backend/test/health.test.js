import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/app.js';
async function check(db,path,status,code){const server=createApp({db,origin:'http://localhost:5173'}).listen(0);try{const res=await fetch(`http://127.0.0.1:${server.address().port}${path}`);assert.equal(res.status,status);const body=await res.json();if(code)assert.equal(body.error.code,code);}finally{await new Promise(resolve=>server.close(resolve));}}
test('live',()=>check({},'/api/v1/health/live',200));
test('ready',()=>check({$queryRaw:async()=>[]},'/api/v1/health/ready',200));
test('unavailable',()=>check({$queryRaw:async()=>{throw Error('offline')}},'/api/v1/health/ready',503,'DATABASE_UNAVAILABLE'));
test('unknown route',()=>check({},'/missing',404,'NOT_FOUND'));
