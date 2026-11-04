import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export interface SiteMediaReference {
  url: string;
  label: string;
  state: 'site';
  href?: string;
  path: string;
}
const extensions=/\.(?:jpe?g|png|webp|avif|gif|svg|ico|mp4|webm|pdf)(?:[?#][^\s]*)?$/i;

/** Literal references are conservative: fixtures/templates count as references too.
 * Draft, publication and history references belong to the generic CMS scanner. */
export function sourceMediaReferences(source:string,file:string,publicOrigin:string):SiteMediaReference[]{
  const site=new URL(publicOrigin);
  if(!['http:','https:'].includes(site.protocol)||site.username||site.password||site.pathname!=='/'||site.search||site.hash)
    throw Error('Cityline public origin must be a bare HTTP(S) origin');
  const matches=source.matchAll(/["'`(]((?:\/(?:brand|original)\/|\/api\/v1\/media\/files\/)[^"'`\s)]+)["'`)]/g);
  const references:SiteMediaReference[]=[];
  const seen=new Set<string>();
  for(const match of matches){
    if(!extensions.test(match[1])||match[1].includes('${'))continue;
    const line=source.slice(0,match.index).split('\n').length;
    const key=match[1]+':'+line;if(seen.has(key))continue;seen.add(key);
    const shared=/components\/(?:Header|Footer)\.tsx$/.test(file);
    references.push({url:match[1],state:'site',label:shared?'Saytın loqosu və menyusu':file.endsWith('.css')?'Saytın görünüşü':'Sayt komponenti və ya hazır şablon',path:`${file}:${line}`,...(shared?{href:site.origin+'/az'}:{})});
  }
  return references;
}

export async function collectCitylineMediaReferences(root:string,publicOrigin:string):Promise<SiteMediaReference[]>{
  const result:SiteMediaReference[]=[];
  let count=0;
  async function walk(directory:string){
    // Missing source trees fail closed; they never produce an "unreferenced" verdict.
    for(const entry of await readdir(directory,{withFileTypes:true})){
      if(entry.isSymbolicLink())throw Error('Source media scan does not follow symbolic links');
      if(entry.name.startsWith('.'))continue;
      const full=path.join(directory,entry.name);
      if(entry.isDirectory())await walk(full);
      else if(/\.(?:ts|tsx|css)$/.test(entry.name)){
        if(++count>1000)throw Error('Source media scan limit exceeded');
        const bytes=await readFile(full);
        if(bytes.length>2*1024*1024)throw Error('Source media file exceeds scan limit');
        result.push(...sourceMediaReferences(bytes.toString('utf8'),path.relative(root,full).replaceAll('\\','/'),publicOrigin));
      }
    }
  }
  await walk(path.join(root,'apps/cityline/src'));
  await walk(path.join(root,'modules/cityline'));
  return result;
}

export function citylineMediaOptions(){
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const directory=process.env.CITYLINE_MEDIA_DIR?path.resolve(process.env.CITYLINE_MEDIA_DIR):path.join(root,'apps/cityline/.data/media');
  return {
    directory,
    publicSources:[{directory:path.join(root,'apps/cityline/public'),urlPrefix:'/'}],
    references:()=>collectCitylineMediaReferences(root,process.env.CITYLINE_PUBLIC_ORIGIN??'http://127.0.0.1:5473'),
  };
}
