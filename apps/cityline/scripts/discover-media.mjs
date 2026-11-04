import {readdir,readFile,mkdir,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../public/',import.meta.url));
const records=[];
async function walk(directory){
  for(const file of await readdir(directory,{withFileTypes:true})){
    const full=path.join(directory,file.name);
    if(file.isDirectory())await walk(full);
    else if(/\.(?:jpe?g|png|webp|avif|gif|svg|mp4|webm|pdf)$/i.test(file.name)){
      const info=await stat(full);
      records.push({url:'/'+path.relative(root,full).replaceAll('\\','/'),bytes:info.size,sha256:createHash('sha256').update(await readFile(full)).digest('hex'),publishedReferences:[],sourceReferences:[]});
    }
  }
}
await walk(root);
const entries=[];let offset=0;
while(offset!==null){
  const response=await fetch('http://127.0.0.1:4201/api/v1/public/entries?offset='+offset);
  if(!response.ok)throw Error('Published content discovery failed');
  const data=await response.json();entries.push(...data.items);
  if(data.nextOffset!==null&&data.nextOffset<=offset)throw Error('Invalid cursor');offset=data.nextOffset;
}
const byUrl=new Map(records.map(r=>[r.url,r]));
function refs(value,jsonPath,entry){
  if(typeof value==='string'&&byUrl.has(value)) byUrl.get(value).publishedReferences.push({entryId:entry.id,slug:entry.slug,revisionId:entry.revisionId,path:jsonPath});
  else if(Array.isArray(value)) value.forEach((v,i)=>refs(v,`${jsonPath}[${i}]`,entry));
  else if(value&&typeof value==='object') for(const [k,v]of Object.entries(value))refs(v,jsonPath+'.'+k,entry);
}
for(const entry of entries)refs(entry.payload,'payload',entry);
const repo=fileURLToPath(new URL('../../../',import.meta.url));
async function scanSource(directory){
  for(const item of await readdir(directory,{withFileTypes:true})){
    const full=path.join(directory,item.name);
    if(item.isDirectory())await scanSource(full);
    else if(/\.(?:ts|tsx|css)$/.test(item.name)){
      const lines=(await readFile(full,'utf8')).split(/\r?\n/);
      for(const record of records)lines.forEach((line,index)=>{if(line.includes(record.url))record.sourceReferences.push({file:path.relative(repo,full).replaceAll('\\','/'),line:index+1})});
    }
  }
}
await scanSource(fileURLToPath(new URL('../../../modules/cityline/',import.meta.url)));
await scanSource(fileURLToPath(new URL('../src/',import.meta.url)));
await mkdir(new URL('../.cache/media-discovery/',import.meta.url),{recursive:true});
await writeFile(new URL('../.cache/media-discovery/public-assets.json',import.meta.url),JSON.stringify({generatedAt:new Date().toISOString(),scope:'Local public files and published JSON only; not an authoritative unused-media report. Draft/history/CSS/code/dynamic references require the owner usage contract.',assets:records.sort((a,b)=>a.url.localeCompare(b.url))},null,2));
console.log(`${records.length} public media assets; ${records.filter(r=>r.publishedReferences.length).length} referenced in published CMS JSON. No content/files uploaded, changed or deleted.`);
