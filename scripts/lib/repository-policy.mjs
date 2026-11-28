import { extname } from 'node:path';
const exact=new Set(['MACHINE_SETUP.txt','README.md','SECURITY.md','CONTRIBUTING.md','.gitignore','.gitattributes','.editorconfig','.nvmrc','package.json','package-lock.json','backend/.env.example','backend/.env.mobile.example','backend/package.json','backend/prisma/schema.prisma','backend/prisma/migrations/migration_lock.toml','frontend/.env.example','frontend/package.json','frontend/index.html','frontend/jsconfig.json','frontend/postcss.config.js','frontend/tailwind.config.js','frontend/vite.config.js','.github/workflows/ci.yml']);
const textExt=new Set(['.js','.jsx','.mjs','.css','.json','.svg','.md','.html','.prisma','.sql','.toml','.yml','.yaml']);
const assetExt=new Set(['.svg','.png','.jpg','.jpeg','.webp','.ico','.woff','.woff2']);
export function allowedPath(p){
  if(p.includes('\\')||p.split('/').some(x=>!x||x==='..')||/(^|\/)(node_modules|dist|coverage|evidence|uploads?|backups?|\.private-learning-files|\.git)(\/|$)/i.test(p))return false;
  if(exact.has(p))return true;
  if(p.split('/').some(s=>s.startsWith('.'))||/(?:secret|credential|password)[-_]?(?:dump|export|backup)|seed-result|\.bak\b|\.dump\b/i.test(p))return false;
  if(/^backend\/prisma\/migrations\/\d{14}_[a-z0-9_]+\/migration\.sql$/.test(p))return true;
  if(p.startsWith('frontend/public/'))return assetExt.has(extname(p).toLowerCase());
  return /^(backend\/(src|test|scripts)|frontend\/(src|test)|scripts|docs\/engineering)\//.test(p)&&textExt.has(extname(p).toLowerCase())&&extname(p)!=='.sql';
}
const signatures=[['private-key',/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],['github-token',/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,})\b/],['aws-access-key',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],['live-payment-key',/\brzp_live_[A-Za-z0-9]{8,}\b/],['cloudinary-url',/cloudinary:\/\/\d+:[A-Za-z0-9_-]{8,}@/],['database-connection',/postgres(?:ql)?:\/\/[^\s'"`]+@[^\s'"`]+/g]];
export function scanText(path,text){
  const issues=[]; for(const [label,pattern] of signatures){
    if(label==='database-connection'){
      // Allow known placeholder/test-only connection strings; never print the actual values.
      for(const match of text.matchAll(pattern)){
        let url;try{url=new URL(match[0]);}catch{issues.push(label);continue;}
        const testNegative = path === 'backend/test/academic-hierarchy-seeder.test.js' && url.hostname === 'example.com' && url.username === 'u' && url.password === 'p' && url.pathname === '/education_erp';
        const safe=testNegative||/^(?:USER|test|erp_ci|postgres|u|fixture)$/i.test(url.username)&&/^(?:PASSWORD|example-only|ci_only_disposable|test|password|pass|p)$/i.test(url.password)&&['127.0.0.1','localhost','[::1]'].includes(url.hostname);
        if(!safe)issues.push(label);
      }
    }else if(pattern.test(text))issues.push(label);
  }
  return [...new Set(issues)].map(label=>({path,label}));
}
export function isText(p){return !/\.(png|jpg|jpeg|webp|ico|woff2?)$/i.test(p);}
