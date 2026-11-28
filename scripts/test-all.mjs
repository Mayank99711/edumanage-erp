import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(resolve(dir,e.name)):e.name.endsWith('.test.js')?[resolve(dir,e.name)]:[]);}
const tests=[...files('backend/test'),...files('frontend/test')];
const result=spawnSync(process.execPath,['--test',...tests],{stdio:'inherit'});
process.exitCode=result.status??1;
