import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, runNpm } from './lib/commands.mjs';
runNpm(['run','build','-w','frontend'], { env: { ...process.env, VITE_API_URL:'/api/v1' } });
writeFileSync(resolve(root,'frontend/dist/.erp-mobile-build.json'), JSON.stringify({api:'/api/v1',mode:'private-mobile-preview'})+'\n');
