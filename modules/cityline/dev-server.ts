import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {PGlite} from '@electric-sql/pglite';
import {drizzle} from 'drizzle-orm/pglite';
import {createApplication,readConfig,checkMigrations,CORE_VERSION,type Database} from '@difcms/cms-api';
import * as schema from '@difcms/cms-api/schema';
import {contentDefinitions} from './cms-seed';
import {citylineMediaOptions} from './media-host';
// The existing Cityline development database and auth configuration remain host-owned.
// Never bootstrap, reseed or auto-migrate an existing installation at preview startup.
const data=new URL('../../apps/cms-api/.cache/cityline/',import.meta.url);
const access=JSON.parse(await readFile(new URL('access.json',data),'utf8'));
const engine=new PGlite(fileURLToPath(new URL('database/',data)));
const db=drizzle(engine,{schema}) as unknown as Database;
await checkMigrations(db);
const system=await createApplication(readConfig({NODE_ENV:'test',HOST:'127.0.0.1',PORT:'4201',DATABASE_URL:'postgresql://local:local@localhost/cityline',AUTH_BASE_URL:'http://127.0.0.1:4201',AUTH_SECRET:access.secret,ALLOWED_ORIGINS:'http://127.0.0.1:5274,http://localhost:5274',CMS_COOKIE_PREFIX:'cms-cityline-dev'}),db,contentDefinitions,{media:citylineMediaOptions()});
await system.server.listen({port:4201,host:'127.0.0.1'});
console.log(`Cityline CMS API:4201; DifCMS ${CORE_VERSION} packaged engine; existing local database/account preserved.`);
let closing=false;
async function close(){if(closing)return;closing=true;await system.app.close();await engine.close();process.exit(0)}
process.on('SIGINT',()=>void close());process.on('SIGTERM',()=>void close());process.stdin.on('data',data=>{if(data.toString().trim()==='stop')void close()});
