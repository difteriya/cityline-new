import {readFile,writeFile,mkdir} from 'node:fs/promises';
const base='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
if(!login.ok)throw Error('Local login failed');
const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; '),headers={origin,cookie};
const publications=await fetch(base+'/public/entries').then(r=>r.json());
const installationResponse=await fetch(base+'/installation',{headers});
if(!installationResponse.ok)throw Error('Installation backup unavailable');
const installation=await installationResponse.json();
if(publications.nextOffset!==null)throw Error('Use a paginated backup; local installation exceeds one page');
const drafts=[];
for(const entry of publications.items){const r=await fetch(base+'/entries/'+entry.id,{headers});if(!r.ok)throw Error('Draft backup unavailable');drafts.push(await r.json())}
const path=new URL('../.cache/upgrade/',import.meta.url);await mkdir(path,{recursive:true});
await writeFile(new URL('content-before-0.1.1.json',path),JSON.stringify({installation,publications,drafts},null,2));
console.log('Local published content and corresponding saved drafts backed up: '+drafts.length+' entries. Database is preserved separately.');
