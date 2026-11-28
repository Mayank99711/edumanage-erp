import {spawnSync} from 'node:child_process';
import {root} from './lib/commands.mjs';
import {sourceFiles,verifySources} from './lib/source-files.mjs';
import {allowedPath,isText,scanText} from './lib/repository-policy.mjs';
try{
 const args=process.argv.slice(2);if(args.some(x=>x!=='--staged'))throw Error('Use --staged to inspect the Git index.');
 if(args.includes('--staged')){
  const git=(params)=>{const r=spawnSync('git',params,{cwd:root,encoding:'utf8',maxBuffer:25*1024*1024});if(r.status!==0)throw Error('Git index inspection failed.');return r.stdout;};
  const rows=git(['ls-files','--stage','-z']).split('\0').filter(Boolean);let count=0;
  for(const row of rows){const i=row.indexOf('\t'),meta=row.slice(0,i).split(' '),p=row.slice(i+1);if(!['100644','100755'].includes(meta[0])||!allowedPath(p))throw Error('Disallowed staged path or mode: '+p);if(isText(p)){const findings=scanText(p,git(['show',':'+p]));if(findings.length)throw Error('Potential secret in '+p+': '+findings.map(x=>x.label).join(', '));}count++;}
  console.log(`Checked ${count} Git-index entries. Manual review still required.`);
 }else console.log(`Checked ${verifySources(root,sourceFiles(root))} allowlisted source files. No matched credential signatures.`);
}catch(e){console.error(e.message);process.exitCode=1;}
