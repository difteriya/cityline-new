import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const api='http://127.0.0.1:4201/api/v1',admin='http://127.0.0.1:5274',site='http://127.0.0.1:5473';
let headers,assets;
async function catalog(){
  if(assets)return assets;
  const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
  const login=await fetch(api+'/auth/sign-in/email',{method:'POST',headers:{origin:admin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
  assert.equal(login.status,200);
  headers={origin:admin,cookie:login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
  assets=[];let offset=0;
  while(offset!==null){
    const response=await fetch(`${api}/media?offset=${offset}`,{headers});assert.equal(response.status,200);
    const page=await response.json();assets.push(...page.items);offset=page.nextOffset;
  }
  return assets;
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('media catalog stays authenticated and the public site exposes only file proxy routes',async()=>{
  assert.equal((await fetch(api+'/media')).status,401);
  assert.equal((await fetch(site+'/api/v1/media')).status,404);
  assert.equal((await fetch(site+'/api/v1/media/upload',{method:'POST',body:'x'})).status,404);
});
test('existing Cityline logo and hero images have source and published usage references',async()=>{
  const items=await catalog();
  const logo=items.find(x=>x.url==='/brand/logo.svg');assert.ok(logo);
  assert.ok(logo.usages.some(x=>x.state==='site'));
  const hero=items.find(x=>x.url==='/original/slide-1.jpeg');assert.ok(hero);
  assert.ok(hero.usages.some(x=>x.state==='published'));
  const trial=items.find(x=>x.url.startsWith('/api/v1/media/files/')&&x.title==='cityline-xidmetler-hero.jpeg');assert.ok(trial);
  assert.ok(trial.usages.some(x=>x.state==='history'),'Restored hero must retain the trial image in revision history');
  const video=items.find(x=>x.title==='cityline-media-qa.mp4');assert.ok(video);assert.equal(video.usages.length,0);
});
test('uploaded image, video and PDF bytes work through both admin and website proxies',async()=>{
  const items=await catalog();
  for(const [filename,kind]of [['cityline-xidmetler-hero.jpeg','image'],['cityline-media-qa.mp4','video'],['cityline-media-qa.pdf','pdf']]){
    const asset=items.find(x=>x.url.startsWith('/api/v1/media/files/')&&(x.title===filename||x.filename===filename||x.caption?.includes(filename)));
    assert.ok(asset,`Upload fixture missing: ${filename}`);assert.equal(asset.kind,kind);
    const expected=await readFile(new URL('../.cache/media-fixtures/'+filename,import.meta.url));
    for(const origin of [site,admin]){
      const response=await fetch(origin+asset.url);assert.equal(response.status,200,filename);
      assert.equal(hash(Buffer.from(await response.arrayBuffer())),hash(expected),filename);
      assert.equal(response.headers.get('x-content-type-options'),'nosniff');
      if(kind==='pdf')assert.match(response.headers.get('content-disposition')??'',/^attachment/i);
    }
    if(kind==='video'){
      const partial=await fetch(site+asset.url,{headers:{range:'bytes=0-31'}});
      assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,32);
      assert.equal(partial.headers.get('content-range'),`bytes 0-31/${expected.length}`);
    }
  }
});
test('stale metadata writes cannot overwrite the library record',async()=>{
  const items=await catalog();const image=items.find(x=>x.url.startsWith('/api/v1/media/files/')&&x.kind==='image');assert.ok(image);
  const response=await fetch(api+'/media/'+image.id,{method:'PATCH',headers:{...headers,'content-type':'application/json','if-match':'"999999"'},body:JSON.stringify({title:'Rejected stale write',alt:'',caption:''})});
  assert.equal(response.status,412);
});
