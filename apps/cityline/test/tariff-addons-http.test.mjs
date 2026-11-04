import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('CMS rejects invalid add-on prices and tariff references without creating records',async()=>{
  const api='http://127.0.0.1:4201/api/v1',origin='http://127.0.0.1:5274';
  const access=JSON.parse(await readFile(new URL('../../cms-api/.cache/cityline/access.json',import.meta.url),'utf8'));
  const login=await fetch(api+'/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(access.owner)});
  assert.equal(login.status,200);
  const headers={origin,'content-type':'application/json',cookie:login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
  const list=async()=>{
    const response=await fetch(api+'/entries?typeKey=cityline.tariff-option',{headers});assert.equal(response.status,200);
    return (await response.json()).items.map(e=>e.id).sort();
  };
  const before=await list(),id='00000007-0000-4000-8000-000000000001';
  for(const payload of [{amountMinor:'-1',tariffIds:[id]},{amountMinor:'125.5',tariffIds:[id]},{amountMinor:'250',tariffIds:[]},{amountMinor:'250',tariffIds:[id,id]}]){
    const response=await fetch(api+'/entries',{method:'POST',headers,body:JSON.stringify({typeKey:'cityline.tariff-option',slug:'rejected-invalid-option-test',title:{az:'Rejected invalid test'},payload,localeApprovals:{az:true,ru:false,en:false}})});
    assert.equal(response.status,422);
  }
  assert.deepEqual(await list(),before);
});
