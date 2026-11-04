import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const backup=new URL('../.cache/hero-images/installation-before.json',import.meta.url);
const data=new URL('../../cms-api/.cache/cityline/',import.meta.url);
if(process.argv.includes('--capture')){
  const access=JSON.parse(await readFile(new URL('access.json',data),'utf8'));
  const origin='http://127.0.0.1:5274',base='http://127.0.0.1:4201/api/v1';
  const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
  if(!login.ok)throw Error('Local login failed');
  const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
  const response=await fetch(base+'/installation',{headers:{origin,cookie}});
  if(!response.ok)throw Error('Local installation unavailable');
  const installation=await response.json();
  if(!installation.id)throw Error('Installation ID unavailable');
  await mkdir(new URL('../.cache/hero-images/',import.meta.url),{recursive:true});
  await writeFile(backup,JSON.stringify({id:installation.id,capturedAt:new Date().toISOString()},null,2));
  console.log('Local installation identity captured; credentials excluded.');
}else if(process.argv.includes('--upgrade')){
  const before=JSON.parse(await readFile(backup,'utf8'));
  const {PGlite}=await import('@electric-sql/pglite');
  const {drizzle}=await import('drizzle-orm/pglite');
  const schema=await import('@difcms/cms-api/schema');
  const {upgradeCoreMetadata}=await import('./operators/upgrade-core-0.1.1-0.1.2.mjs');
  const engine=new PGlite(fileURLToPath(new URL('database/',data)));
  try{
    const result=await upgradeCoreMetadata(drizzle(engine,{schema}),{expectedInstallationId:before.id,fromVersion:'0.1.1',toVersion:'0.1.2'});
    console.log(JSON.stringify(result));
  }finally{await engine.close()}
}else throw Error('Use --capture while API is running, or --upgrade only after API shutdown and database backup.');
