import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {DrizzleCmsRepository,type Database} from '@difcms/cms-api';
import * as schema from '@difcms/cms-api/schema';
import {upgradeCoreMetadata} from './operators/upgrade-core-0.1.0-0.1.1.mjs';
const before=JSON.parse(await readFile(new URL('../apps/cityline/.cache/upgrade/content-before-0.1.1.json',import.meta.url),'utf8'));
if(!before.installation.id)throw Error('Installation identity missing from operator backup');
const engine=new PGlite(fileURLToPath(new URL('../apps/cms-api/.cache/cityline/database/',import.meta.url)));
try{
 const db=drizzle(engine,{schema}) as unknown as Database;
 const result=await upgradeCoreMetadata(db,{expectedInstallationId:before.installation.id,fromVersion:'0.1.0',toVersion:'0.1.1'});
 await new DrizzleCmsRepository(db).ready();
 console.log('Explicit local core metadata upgrade complete; ready check PASS; changed='+result.changed);
}finally{await engine.close()}
