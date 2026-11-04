import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {coreManifests} from '@difcms/page-renderer';
import {initialHeroImage} from '../../../modules/cityline/hero-images';
import type {BuilderPage} from '../../../modules/cityline/cms-seed';

// Explicit local-development content migration. Never connects to WordPress/production.
const base='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
const heroManifest=coreManifests.find(m=>m.type==='hero');
if(!['image','imageAlt'].every(key=>heroManifest?.controls.some(c=>c.key===key)))
  throw Error('Install the image-capable DifCMS hero package before migrating content');
const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
const login=await fetch(base+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
if(!login.ok)throw Error('Local login failed');
const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
const headers={origin,cookie,'content-type':'application/json'};
const entries:any[]=[];
let offset:number|null=0;
while(offset!==null){
  const response:Response=await fetch(base+'/public/entries?offset='+offset);
  if(!response.ok)throw Error('Public content unavailable');
  const data:{items:any[];nextOffset:number|null}=await response.json();entries.push(...data.items);
  if(data.nextOffset!==null&&(!Number.isInteger(data.nextOffset)||data.nextOffset<=offset))throw Error('Invalid pagination');
  offset=data.nextOffset;
}
const targets:{before:any;after:any;etag:string}[]=[];
for(const published of entries.filter(e=>e.slug&&e.payload.builderPage)){
  const response=await fetch(base+'/entries/'+published.id,{headers});
  if(!response.ok||!response.headers.get('etag'))throw Error('Unable to read draft '+published.slug);
  const current=await response.json();
  if(current.payload.heroImagesRevision==='cityline-inner-hero-v1')continue;
  if(!isDeepStrictEqual(current.payload,published.payload)||!isDeepStrictEqual(current.title,published.title)||!isDeepStrictEqual(current.localeApprovals,published.localeApprovals))
    throw Error('Unpublished draft preserved; review before migrating: '+current.slug);
  const choice=initialHeroImage(current);
  const builder=structuredClone(current.payload.builderPage) as BuilderPage;
  const hero=builder.sections.find(s=>s.type==='hero');
  if(!hero||!choice||hero.props.image)continue; // Preserve deliberately configured media.
  hero.props.image=choice.image;
  hero.localizedProps.az.imageAlt=choice.alt;
  const after={typeKey:current.typeKey,slug:current.slug,title:current.title,payload:{...current.payload,builderPage:builder,heroImagesRevision:'cityline-inner-hero-v1'},localeApprovals:current.localeApprovals};
  targets.push({before:current,after,etag:response.headers.get('etag')!});
}
console.log('Preflight passed; inner pages to update: '+targets.length+'; homepage excluded.');
if(!process.argv.includes('--apply')){console.log('Dry run only; use --apply for local save/publish.');process.exit(0)}
if(targets.length){
  const directory=new URL('../.cache/hero-images/',import.meta.url);
  await mkdir(directory,{recursive:true});
  const backup=new URL('before-'+Date.now()+'.json',directory);
  await writeFile(backup,JSON.stringify(targets.map(({before,after})=>({before,after})),null,2));
  for(const target of targets){
    const saved=await fetch(base+'/entries/'+target.before.id,{method:'PATCH',headers:{...headers,'if-match':target.etag},body:JSON.stringify(target.after)});
    if(!saved.ok)throw Error('Save failed for '+target.before.slug+': '+saved.status);
    const etag=saved.headers.get('etag');if(!etag)throw Error('Save returned no concurrency token');
    const published=await fetch(base+'/entries/'+target.before.id+'/publish',{method:'POST',headers:{...headers,'if-match':etag},body:'{}'});
    if(!published.ok)throw Error('Publish failed for '+target.before.slug+': '+published.status);
    console.log('Published hero image: '+target.before.slug);
  }
  console.log('Existing draft/public payloads backed up under apps/cityline/.cache/hero-images; no home/price changes.');
}
