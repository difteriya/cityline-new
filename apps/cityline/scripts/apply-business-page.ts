import {readFile} from 'node:fs/promises';
import {migrationEntries} from '../../../modules/cityline/cms-seed';
// Local-only, idempotent addition. Existing customer-authored pages are never replaced.
const base='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
const published=await fetch(base+'/public/entries?typeKey=cityline.page').then(r=>r.json());
if(published.items.some((e:{slug:string})=>e.slug==='biznes')){console.log('Business page already published; preserved.')}else{
const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
if(!login.ok)throw Error('Local login failed');
const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
const headers={origin,cookie,'content-type':'application/json'};
const listResponse=await fetch(base+'/entries?typeKey=cityline.page',{headers});
if(!listResponse.ok)throw Error('Unable to inspect existing drafts');
const list=await listResponse.json();
if(list.items.some((e:{slug:string})=>e.slug==='biznes'))throw Error('Existing business draft preserved; review it manually');
const {id,...input}=migrationEntries.find(e=>e.slug==='biznes')!;
const saved=await fetch(base+'/entries',{method:'POST',headers,body:JSON.stringify(input)});
if(!saved.ok)throw Error('Create failed: '+saved.status+' '+await saved.text());
const entry=await saved.json();
const result=await fetch(base+'/entries/'+entry.id+'/publish',{method:'POST',headers:{...headers,'if-match':saved.headers.get('etag')!},body:'{}'});
if(!result.ok)throw Error('Publish failed: '+result.status);
console.log('Local CMS-editable business page published.');
}
