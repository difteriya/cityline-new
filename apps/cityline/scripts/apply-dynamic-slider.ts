import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {coreManifests,validatePage,type Page} from '@difcms/page-renderer';
import {citylineManifests} from '../../../modules/cityline/blocks';
import {upgradeLegacySlider} from '../../../modules/cityline/slider';

// Explicit local content migration; never called by preview startup or against WordPress.
async function main(){
const base='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
const id='00000007-0000-4000-8000-0000f2f105a4';
const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
if(!login.ok)throw Error('Local login failed');
const headers={origin,'content-type':'application/json',cookie:login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
const response=await fetch(base+'/entries/'+id,{headers});
if(!response.ok||!response.headers.get('etag'))throw Error('Home draft unavailable');
const current=await response.json();
const publications:any[]=[];let offset:number|null=0;
while(offset!==null){
  const response:Response=await fetch(base+'/public/entries?offset='+offset);if(!response.ok)throw Error('Public content unavailable');
  const page:{items:any[];nextOffset:number|null}=await response.json();publications.push(...page.items);
  if(page.nextOffset!==null&&page.nextOffset<=offset)throw Error('Invalid cursor');
  offset=page.nextOffset;
}
const published=publications.find(e=>e.id===id);if(!published)throw Error('Home publication missing');
const content=(entry:any)=>({id:entry.id,typeKey:entry.typeKey,slug:entry.slug,title:entry.title,payload:entry.payload,localeApprovals:entry.localeApprovals});
const backup=new URL('../.cache/dynamic-slider/latest.json',import.meta.url);
if(process.argv.includes('--verify')){
  const saved=JSON.parse(await readFile(backup,'utf8'));
  if(!isDeepStrictEqual(content(current),{id,...saved.after})||!isDeepStrictEqual(content(published),{id,...saved.after}))throw Error('Home draft/public differs from planned migrated content');
  for(const prior of saved.otherPublications){
    if(!isDeepStrictEqual(content(publications.find(e=>e.id===prior.id)),content(prior)))throw Error('Other published content changed');
  }
  console.log('PASS: home draft/public equals migrated baseline; other30 publications unchanged.');
  return;
}
if(!isDeepStrictEqual(content(current),content(published)))throw Error('Unpublished home draft preserved; review before migration');
const page=structuredClone(current.payload.builderPage) as Page;
const slider=page.sections.find(s=>s.type==='cityline.slider');if(!slider)throw Error('Home slider missing');
if(Object.hasOwn(slider.props,'slides')){console.log('Dynamic collection already exists; no content change.');return}
const upgraded=upgradeLegacySlider(slider);
page.sections=page.sections.map(s=>s.id===slider.id?upgraded:s);
const report=validatePage(page,[...coreManifests,...citylineManifests]);
if(!report.canPublish)throw Error('Install the repeater-capable manifest/engine before migrating');
const after={typeKey:current.typeKey,slug:current.slug,title:current.title,payload:{...current.payload,builderPage:page},localeApprovals:current.localeApprovals};
console.log(`Preflight PASS: ${(upgraded.props.slides as unknown[]).length} slides, ${page.sections.length} sections; original content preserved.`);
if(!process.argv.includes('--apply')){console.log('Dry run only.');return}
await mkdir(new URL('../.cache/dynamic-slider/',import.meta.url),{recursive:true});
const snapshot=JSON.stringify({before:current,after,otherPublications:publications.filter(e=>e.id!==id)},null,2);
await writeFile(new URL(`../.cache/dynamic-slider/before-${Date.now()}.json`,import.meta.url),snapshot);
await writeFile(backup,snapshot);
const saved=await fetch(base+'/entries/'+id,{method:'PATCH',headers:{...headers,'if-match':response.headers.get('etag')!},body:JSON.stringify(after)});
if(!saved.ok)throw Error('Home save failed: '+saved.status);
const result=await saved.json();
if(!isDeepStrictEqual(result.localeApprovals,current.localeApprovals))throw Error('Locale approval changed; draft preserved for review, not published');
const etag=saved.headers.get('etag');if(!etag)throw Error('Missing save concurrency token');
const publication=await fetch(base+'/entries/'+id+'/publish',{method:'POST',headers:{...headers,'if-match':etag},body:'{}'});
if(!publication.ok)throw Error('Home publish failed: '+publication.status);
console.log('Dynamic slider saved/published locally; previous home + other publication baseline retained.');
}
await main();
