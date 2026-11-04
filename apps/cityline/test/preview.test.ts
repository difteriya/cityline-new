import test from 'node:test';
import assert from 'node:assert/strict';
import {readPreviewEntries} from '../../../modules/cityline/published-preview.ts';
test('CMS preview fetches unfiltered publications and includes following pages',async()=>{
 const paths:string[]=[];
 const rows=[{id:'service',typeKey:'cityline.service'},{id:'settings',typeKey:'cityline.site-settings'}];
 const items=await readPreviewEntries((async(input)=>{
  const path=String(input);paths.push(path);
  assert.ok(!path.includes('typeKey='));
  return Response.json({items:[rows[paths.length-1]],nextOffset:paths.length===1?50:null});
 }) as typeof fetch);
 assert.deepEqual(paths,['/api/v1/public/entries?offset=0','/api/v1/public/entries?offset=50']);
 assert.deepEqual(items,rows);
});
test('CMS preview rejects a broken publication cursor',async()=>{
 await assert.rejects(()=>readPreviewEntries((async()=>Response.json({items:[],nextOffset:0}))as typeof fetch),/pagination/);
});
