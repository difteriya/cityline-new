import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const backup=new URL('../.cache/media-upgrade/before.json',import.meta.url);
const data=new URL('../../cms-api/.cache/cityline/',import.meta.url);
if(process.argv.includes('--capture')){
  const access=JSON.parse(await readFile(new URL('access.json',data),'utf8'));
  const origin='http://127.0.0.1:5274',base='http://127.0.0.1:4201/api/v1';
  const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
  if(!login.ok)throw Error('Local login failed');
  const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
  const headers={origin,cookie};
  const response=await fetch(base+'/installation',{headers});
  if(!response.ok)throw Error('Installation unavailable');
  const installation=await response.json();if(!installation.id)throw Error('Installation ID missing');
  const entries=[];let offset=0;
  while(offset!==null){
    const response=await fetch(base+'/public/entries?offset='+offset);
    if(!response.ok)throw Error('Published content unavailable');
    const page=await response.json();
    if(page.nextOffset!==null&&page.nextOffset<=offset)throw Error('Invalid cursor');
    for(const item of page.items){
      const draft=await fetch(base+'/entries/'+item.id,{headers});
      if(!draft.ok)throw Error('Draft snapshot unavailable');
      entries.push({published:item,draft:await draft.json()});
    }
    offset=page.nextOffset;
  }
  await mkdir(new URL('../.cache/media-upgrade/',import.meta.url),{recursive:true});
  await writeFile(backup,JSON.stringify({installation,capturedAt:new Date().toISOString(),entries},null,2));
  console.log(`Captured local installation and ${entries.length} draft/public entries; credentials excluded.`);
}else if(process.argv.includes('--verify')){
  const before=JSON.parse(await readFile(backup,'utf8'));
  const access=JSON.parse(await readFile(new URL('access.json',data),'utf8'));
  const base='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
  const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
  assert.equal(login.status,200);
  const headers={origin,cookie:login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
  const installation=await (await fetch(base+'/installation',{headers})).json();
  assert.equal(installation.id,before.installation.id);
  const expectedVersion=process.argv.includes('--refresh')?'0.1.4':'0.1.3';
  assert.equal(installation.coreVersion,expectedVersion);
  const preserved=value=>Object.fromEntries(['id','slug','title','payload','typeKey','localeApprovals'].map(key=>[key,value[key]]));
  let count=0,offset=0;
  while(offset!==null){
    const response=await fetch(base+'/public/entries?offset='+offset);assert.equal(response.status,200);
    const page=await response.json();
    for(const published of page.items){
      const previous=before.entries.find(e=>e.published.id===published.id);assert.ok(previous);
      assert.deepEqual(preserved(published),preserved(previous.published),`Published content changed: ${published.id}`);
      const response=await fetch(base+'/entries/'+published.id,{headers});assert.equal(response.status,200);
      assert.deepEqual(preserved(await response.json()),preserved(previous.draft),`Draft content changed: ${published.id}`);
      count++;
    }
    if(page.nextOffset!==null)assert.ok(page.nextOffset>offset);
    offset=page.nextOffset;
  }
  assert.equal(count,before.entries.length);
  console.log(`PASS: same installation, existing admin login, all ${count} draft/public contents and locale approvals preserved; core${expectedVersion}.`);
}else if(process.argv.includes('--upgrade')){
  const before=JSON.parse(await readFile(backup,'utf8'));
  const {PGlite}=await import('@electric-sql/pglite');
  const {drizzle}=await import('drizzle-orm/pglite');
  const schema=await import('@difcms/cms-api/schema');
  const {migrate,CORE_VERSION,DrizzleCmsRepository}=await import('@difcms/cms-api');
  if(CORE_VERSION!=='0.1.3')throw Error('Install the verified0.1.3 packages first');
  const {upgradeCoreMetadata}=await import('./operators/upgrade-core-0.1.2-0.1.3.mjs');
  const engine=new PGlite(fileURLToPath(new URL('database/',data)));
  try{
    const db=drizzle(engine,{schema});
    // Explicit, host-owned operation after API shutdown and a complete database backup.
    await migrate(db);
    const result=await upgradeCoreMetadata(db,{expectedInstallationId:before.installation.id,fromVersion:'0.1.2',toVersion:'0.1.3'});
    await new DrizzleCmsRepository(db).ready();
    console.log(JSON.stringify({...result,ready:true}));
  }finally{await engine.close()}
}else throw Error('Use --capture while API is running, or --upgrade only after API shutdown and verified backups.');
