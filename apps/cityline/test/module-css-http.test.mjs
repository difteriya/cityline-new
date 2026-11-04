import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('Cityline API rejects unsafe and oversized module styles without creating a draft revision',async()=>{
  const api='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
  const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
  const login=await fetch(api+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
  assert.equal(login.status,200);
  const headers={origin,'content-type':'application/json',cookie:login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
  const url=api+'/entries/00000007-0000-4000-8000-0000f2f105a4';
  const response=await fetch(url,{headers});assert.equal(response.status,200);
  const before=await response.json(),etag=response.headers.get('etag');assert.ok(etag);
  const input={typeKey:before.typeKey,slug:before.slug,title:before.title,payload:before.payload,localeApprovals:before.localeApprovals};
  for(const css of ['@import "https://example.invalid/tracker.css";','.cl-slider {background-image:url(https://example.invalid/tracker.png)}',' '.repeat(8193)]){
    const data=structuredClone(input);data.payload.builderPage.sections[0].customCSS=css;
    const rejected=await fetch(url,{method:'PATCH',headers:{...headers,'if-match':etag},body:JSON.stringify(data)});
    if(rejected.ok){
      // Fail visibly, but first recover the exact local draft if the validator regresses.
      const recovery=await fetch(url,{method:'PATCH',headers:{...headers,'if-match':rejected.headers.get('etag')},body:JSON.stringify(input)});
      assert.ok(recovery.ok,'Unexpectedly accepted styles; draft recovery failed');
      assert.fail('Unsafe module CSS unexpectedly accepted; original draft recovered');
    }
    assert.ok([400,422].includes(rejected.status),`Expected validation rejection, got ${rejected.status}`);
    const after=await fetch(url,{headers});assert.equal(after.headers.get('etag'),etag);
    assert.deepEqual(await after.json(),before);
  }
});
