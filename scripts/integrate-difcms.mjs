import {readFile,writeFile,mkdir,cp} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const release=resolve(root,'../DifCMS/.cache/releases/0.1.1');
const manifest=JSON.parse(await readFile(join(release,'release.json'),'utf8'));
await mkdir(join(root,'vendor/difcms'),{recursive:true});
for(const item of manifest.packages){
 const bytes=await readFile(join(release,item.filename));
 if(createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('Release hash mismatch');
 await writeFile(join(root,'vendor/difcms',item.filename),bytes);
}
await cp(join(release,'release.json'),join(root,'vendor/difcms/release.json'));
const starter=JSON.parse(await readFile(join(release,'starter/package.json'),'utf8'));
const pkg={...starter,name:'@cityline/cms-host',license:'UNLICENSED',scripts:{'dev:cms-api':'tsx modules/cityline/dev-server.ts','dev:cms-admin':'vite --config apps/cityline-cms/vite.config.ts','build:cms-admin':'vite build --config apps/cityline-cms/vite.config.ts'},dependencies:{...starter.dependencies,'@electric-sql/pglite':'0.5.10','drizzle-orm':'0.45.4'}};
await writeFile(join(root,'package.json'),JSON.stringify(pkg,null,2)+'\n');
// Seed the lock from previously pinned third-party trees. npm must reconcile this below.
const packages={'':{name:pkg.name,version:pkg.version,license:pkg.license,dependencies:pkg.dependencies,devDependencies:pkg.devDependencies}};
for(const sub of ['apps/cms-admin','apps/cms-api']){
 const lock=JSON.parse(await readFile(join(root,sub,'package-lock.json'),'utf8'));
 for(const [key,value]of Object.entries(lock.packages))if(key.startsWith('node_modules/')&&!key.includes('@cityline/')&&!key.includes('@difcms/'))packages[key]=value;
}
await writeFile(join(root,'package-lock.json'),JSON.stringify({name:pkg.name,version:pkg.version,lockfileVersion:3,requires:true,packages},null,2)+'\n');
console.log('DifCMS 0.1.1 hashes verified; four local tarballs copied; host manifest and lock seed prepared.');
