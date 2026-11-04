// Recover the exact pre-CSS home payload after UI clear/save/publish acceptance.
// Blank optional customCSS is the only difference allowed; unrelated edits abort.
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
if(!process.argv.includes('--restore'))throw Error('Explicit --restore required');
const api='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
const baseline=JSON.parse(await readFile(new URL('../.cache/dynamic-slider/latest.json',import.meta.url),'utf8')).after;
const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
const login=await fetch(api+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
if(!login.ok)throw Error('Local login failed');
const headers={origin,'content-type':'application/json',cookie:login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
const path=api+'/entries/00000007-0000-4000-8000-0000f2f105a4';
const response=await fetch(path,{headers});if(!response.ok)throw Error('Draft unavailable');
const current=await response.json();
const publications=await (await fetch(api+'/public/entries?typeKey=cityline.page')).json();
const published=publications.items.find(e=>e.id===current.id);if(!published)throw Error('Publication missing');
const normalize=entry=>{
  const input=structuredClone({typeKey:entry.typeKey,slug:entry.slug,title:entry.title,payload:entry.payload,localeApprovals:entry.localeApprovals});
  for(const section of input.payload.builderPage.sections){
    if(section.customCSS===undefined)continue;
    if(section.customCSS!=='')throw Error('Nonempty CSS preserved; trial must first be cleared in UI');
    delete section.customCSS;
  }
  return input;
};
if(!isDeepStrictEqual(normalize(current),baseline)||!isDeepStrictEqual(normalize(published),baseline))throw Error('Unrelated edits found; exact trial recovery aborted');
const saved=await fetch(path,{method:'PATCH',headers:{...headers,'if-match':response.headers.get('etag')},body:JSON.stringify(baseline)});
if(!saved.ok)throw Error('Recovery save failed: '+saved.status);
const publication=await fetch(path+'/publish',{method:'POST',headers:{...headers,'if-match':saved.headers.get('etag')},body:'{}'});
if(!publication.ok)throw Error('Recovery publish failed: '+publication.status);
console.log('Exact baseline recovered after CSS clear acceptance; no unrelated payload changed.');
