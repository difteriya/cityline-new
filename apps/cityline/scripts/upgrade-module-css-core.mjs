// Run only after stopping the local API and completing database/upload backups.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import * as schema from '@difcms/cms-api/schema';
import {checkMigrations,CORE_VERSION,DrizzleCmsRepository} from '@difcms/cms-api';

if(!process.argv.includes('--upgrade')||CORE_VERSION!=='0.1.6')throw Error('Explicit --upgrade and verified0.1.6 packages required');
const {upgradeCoreMetadata}=await import('./operators/upgrade-core-0.1.5-0.1.6.mjs');
const before=JSON.parse(await readFile(new URL('../.cache/media-upgrade/before.json',import.meta.url),'utf8'));
const engine=new PGlite(fileURLToPath(new URL('../../cms-api/.cache/cityline/database/',import.meta.url)));
try{
  const db=drizzle(engine,{schema});await checkMigrations(db);
  const result=await upgradeCoreMetadata(db,{expectedInstallationId:before.installation.id,fromVersion:'0.1.5',toVersion:'0.1.6'});
  await new DrizzleCmsRepository(db).ready();console.log(JSON.stringify({...result,ready:true}));
}finally{await engine.close()}
