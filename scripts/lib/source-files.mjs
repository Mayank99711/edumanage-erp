import {readdirSync,lstatSync,readFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {allowedPath,scanText,isText} from './repository-policy.mjs';
const skip=new Set(['node_modules','.git','dist','coverage','evidence','.private-learning-files','uploads','backups','backup','.cache','.vite']);
export function sourceFiles(root){
 const result=[];function walk(dir){for(const entry of readdirSync(dir,{withFileTypes:true})){if(skip.has(entry.name))continue;const path=resolve(dir,entry.name);const rel=relative(root,path).replaceAll('\\','/');if(entry.isSymbolicLink()){if(allowedPath(rel))throw Error('Symbolic link rejected: '+rel);continue;}if(entry.isDirectory()){if(!entry.name.startsWith('.')||entry.name==='.github')walk(path);}else if(entry.isFile()&&allowedPath(rel))result.push(rel);}}walk(root);return result.sort();
}
export function verifySources(root,paths){const issues=[];for(const p of paths){const file=resolve(root,p);if(!allowedPath(p)||!lstatSync(file).isFile())throw Error('Unexpected source path: '+p);if(isText(p))issues.push(...scanText(p,readFileSync(file,'utf8')));}if(issues.length){for(const item of issues)console.error(`${item.path}: possible ${item.label}`);throw Error('Review potential secrets before publishing. No secret values were printed.');}return paths.length;}
