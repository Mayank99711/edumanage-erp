import {existsSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {resolve,relative,dirname,isAbsolute} from 'node:path';
import {root} from './lib/commands.mjs';
import {sourceFiles,verifySources} from './lib/source-files.mjs';
try{
 const dest=resolve(process.argv[2]||'');
 const rel=relative(root,dest);
 if(process.argv.length!==3||!rel||(!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&rel!=='..'&&!isAbsolute(rel))||existsSync(dest))throw Error('Specify a new, non-existing export directory outside the current project.');
 const files=sourceFiles(root);verifySources(root,files);
 mkdirSync(dest,{recursive:false});try{for(const p of files){const out=resolve(dest,p);mkdirSync(dirname(out),{recursive:true});copyFileSync(resolve(root,p),out);}}catch(e){rmSync(dest,{recursive:true,force:true});throw e;}
 console.log(`Exported ${files.length} reviewed-by-policy source files to ${dest}. Inspect source/assets before committing; this scan is not a complete secret audit.`);
}catch(e){console.error(e.message);process.exitCode=1;}
