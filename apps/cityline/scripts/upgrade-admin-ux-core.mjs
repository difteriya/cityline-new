// Explicit upgrade after verifying packages and taking a closed database/media backup.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import * as schema from '@difcms/cms-api/schema';
import {checkMigrations,CORE_VERSION,DrizzleCmsRepository} from '@difcms/cms-api';
if(!process.argv.includes('--upgrade')||CORE_VERSION!=='0.1.8')throw Error('Explicit --upgrade and verified0.1.8 packages required');
const {upgradeCoreMetadata}=await import('./operators/upgrade-core-0.1.7-0.1.8.mjs');
const before=JSON.parse(await readFile(new URL('../.cache/media-upgrade/before.json',import.meta.url),'utf8'));
const engine=new PGlite(fileURLToPath(new URL('../../cms-api/.cache/cityline/database/',import.meta.url)));
try{
  const db=drizzle(engine,{schema});await checkMigrations(db);
  const result=await upgradeCoreMetadata(db,{expectedInstallationId:before.installation.id,fromVersion:'0.1.7',toVersion:'0.1.8'});
  await new DrizzleCmsRepository(db).ready();console.log(JSON.stringify({...result,ready:true}));
}finally{await engine.close()}
