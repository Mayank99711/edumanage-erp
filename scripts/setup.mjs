import { copyFileSync, existsSync, constants } from 'node:fs';
import { resolve } from 'node:path';
import { root, runNpm } from './lib/commands.mjs';
const args=process.argv.slice(2);
try {
  if(args.some(x=>x!=='--configure-only')) throw new Error('Usage: npm run setup [-- --configure-only]');
  if(Number(process.versions.node.split('.')[0])<22)throw new Error('Install Node.js 22 or newer (22.x is the tested toolchain).');
  for(const base of ['backend/.env','frontend/.env','backend/.env.mobile']) {
    const path=resolve(root,base);
    if(!existsSync(path)){copyFileSync(path+'.example',path,constants.COPYFILE_EXCL);console.log('Created '+base+' from example; configure before use.');}
    else console.log('Preserved '+base);
  }
  if(!args.includes('--configure-only')){
    runNpm(['ci','--no-audit','--no-fund']);
    runNpm(['run','db:validate']);
    runNpm(['run','db:generate']);
  }
  console.log('Setup finished. Configure PostgreSQL and backend/.env, then follow README. No migrations, seeds or data deletion were run.');
}catch(e){console.error(e.message);process.exitCode=1;}
