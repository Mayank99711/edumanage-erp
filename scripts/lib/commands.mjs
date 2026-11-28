import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export const root = fileURLToPath(new URL('../../', import.meta.url));
export function run(command, args, options={}) {
  const result = spawnSync(command,args,{cwd:root,stdio:'inherit',...options});
  if(result.error || result.status !== 0) throw new Error(`${command} failed (exit ${result.status ?? 'unavailable'}).`);
  return result;
}
export function runNpm(args, options={}) {
  const cli=process.env.npm_execpath;
  if(cli) return run(process.execPath,[cli,...args],options);
  return run(process.platform==='win32'?'npm.cmd':'npm',args,{...options,shell:process.platform==='win32'});
}
