import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

for (const name of ['DifIntel','DifCMS']) {
  const root=join('F:/Codex GPT',name);
  const files=execFileSync('git',['-C',root,'ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
  if(!files.length) throw Error(`${name}: no staged source`);
  const problems=[];
  for(const file of files){
    if(/(^|\/)(node_modules|dist|\.cache|\.git|\.next)(\/|$)|(^|\/)\.env(\.|$)|access\.json$/.test(file)&&!file.endsWith('.env.example')) problems.push(`${file}: excluded artifact`);
    const text=await readFile(join(root,file),'utf8');
    if(/gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) problems.push(`${file}: credential signature`);
    if(/\/(?:src|test)\//.test('/'+file)&&/from\s+['"][^'"]*Cityline[\\/]|@cityline\//i.test(text)) problems.push(`${file}: old runtime dependency`);
  }
  if(problems.length) throw Error(problems.join('\n'));
  console.log(`${name}: ${files.length} staged files; excluded-artifact, credential-signature and old runtime import checks PASS`);
}
