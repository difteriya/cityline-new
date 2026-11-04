import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {sourceMediaReferences,collectCitylineMediaReferences,citylineMediaOptions} from '../../../modules/cityline/media-host.ts';
import {contentDefinitions,migrationEntries} from '../../../modules/cityline/cms-seed.ts';

test('audit PDF accepts a local uploaded document without relaxing external account URL rules',()=>{
  const definition=contentDefinitions.find(d=>d.typeKey==='cityline.site-settings')!;
  const payload=migrationEntries.find(e=>e.typeKey===definition.typeKey)!.payload;
  const local='/api/v1/media/files/12345678-1234-4234-8234-123456789abc.pdf';
  assert.doesNotThrow(()=>definition.validate({...payload,audit:local}));
  assert.throws(()=>definition.validate({...payload,account:local}));
  for(const audit of [local.replace('.pdf','.html'),'/private/audit.pdf','javascript:alert(1)'])
    assert.throws(()=>definition.validate({...payload,audit}));
});

test('host media usage discovers exact static and upload literals without treating dynamic code as a file',()=>{
  const source=`<img src="/brand/logo.svg"/>\n.logo{background:url('/original/features.webp')}\nconst image='/api/v1/media/files/12345678-1234-4234-8234-123456789abc.png';\nconst dynamic='/brand/content-'+id+'.jpeg';`;
  const refs=sourceMediaReferences(source,'apps/cityline/src/components/Header.tsx','http://127.0.0.1:5473');
  assert.deepEqual(refs.map(r=>r.url),['/brand/logo.svg','/original/features.webp','/api/v1/media/files/12345678-1234-4234-8234-123456789abc.png']);
  assert.ok(refs.every(r=>r.state==='site'&&r.href==='http://127.0.0.1:5473/az'));
  assert.ok(refs[1].path.endsWith(':2'));
});
test('host media references reject ambiguous public origins',()=>{
  for(const origin of ['https://user:pass@example.com','https://example.com/subpath','ftp://example.com','https://example.com/?key=private'])
    assert.throws(()=>sourceMediaReferences('', 'Header.tsx',origin));
});
test('host media source scan includes the actual logo and fails when source trees are missing',async()=>{
  const root=fileURLToPath(new URL('../../../',import.meta.url));
  const refs=await collectCitylineMediaReferences(root,'http://127.0.0.1:5473');
  assert.ok(refs.some(r=>r.url==='/brand/logo.svg'&&r.path.includes('Header.tsx')));
  await assert.rejects(()=>collectCitylineMediaReferences(root+'/missing-source-root','http://127.0.0.1:5473'));
  const options=citylineMediaOptions();
  assert.equal(options.publicSources[0].urlPrefix,'/');
  assert.notEqual(options.directory,options.publicSources[0].directory);
});
