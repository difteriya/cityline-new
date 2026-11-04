import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {originalHomeSections} from '../../../modules/cityline/home-layout';
import {section} from '../../../modules/cityline/cms-seed';
// Explicitly local development migration. It cannot target the live WordPress site.
const base='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
if(!login.ok)throw Error('Local login failed');
const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
const headers={origin,cookie,'content-type':'application/json'};
const response=await fetch(base+'/entries/00000007-0000-4000-8000-0000f2f105a4',{headers});if(!response.ok)throw Error('Homepage unavailable');
const current=await response.json();
if(current.payload.designRevision==='cityline-home-original-v1'){console.log('Home design migration already applied')}else{
const published=await fetch(base+'/public/entries?typeKey=cityline.page&slug=').then(r=>r.json());
const publicHome=published.items.find((e:{id:string})=>e.id===current.id);
if(!publicHome||!isDeepStrictEqual(current.payload,publicHome.payload)||!isDeepStrictEqual(current.title,publicHome.title))throw Error('Unpublished home draft exists; refusing to overwrite');
await mkdir(new URL('../.cache/home-design/',import.meta.url),{recursive:true});
await writeFile(new URL('../.cache/home-design/before-'+Date.now()+'.json',import.meta.url),JSON.stringify(current,null,2));
const oldSections=current.payload.builderPage.sections;
const sections=originalHomeSections(section);
const oldHero=oldSections.find((s:{type:string})=>s.type==='hero');
if(oldHero?.localizedProps?.az?.title)sections[0].localizedProps.az.title=oldHero.localizedProps.az.title;
const tariff=sections.find(s=>s.type==='cityline.tariffs')!;
tariff.dataBindings=oldSections.find((s:{type:string})=>s.type==='cityline.tariffs')?.dataBindings??{};
// Keep any deliberately added custom widgets; replace only the previous demo home composition.
sections.push(...oldSections.filter((s:{type:string})=>!['hero','cityline.tariffs','cityline.services','cityline.campaigns','cityline.technical'].includes(s.type)));
const draft={typeKey:current.typeKey,slug:current.slug,title:current.title,payload:{...current.payload,designRevision:'cityline-home-original-v1',builderPage:{...current.payload.builderPage,sections}},localeApprovals:current.localeApprovals};
const saved=await fetch(base+'/entries/'+current.id,{method:'PATCH',headers:{...headers,'if-match':response.headers.get('etag')!},body:JSON.stringify(draft)});if(!saved.ok)throw Error('Save failed: '+saved.status);
const publish=await fetch(base+'/entries/'+current.id+'/publish',{method:'POST',headers:{...headers,'if-match':saved.headers.get('etag')!},body:'{}'});if(!publish.ok)throw Error('Publish failed: '+publish.status);
console.log('Local homepage migrated/published with 9 editable sections; previous draft backed up.');
}
