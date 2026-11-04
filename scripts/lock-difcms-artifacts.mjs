import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const release=JSON.parse(await readFile(new URL('vendor/difcms/release.json',root),'utf8'));
for(const sub of ['', 'apps/cityline/']){
 const base=new URL(sub,root),pkg=JSON.parse(await readFile(new URL('package.json',base),'utf8')),lock=JSON.parse(await readFile(new URL('package-lock.json',base),'utf8'));
 lock.packages['']={name:pkg.name,version:pkg.version,license:pkg.license,dependencies:pkg.dependencies,devDependencies:pkg.devDependencies};
 if(!sub){const builder=JSON.parse(await readFile(new URL('packages/page-builder/package-lock.json',root),'utf8'));for(const [key,entry]of Object.entries(builder.packages))if(key.startsWith('node_modules/@dnd-kit/'))lock.packages[key]=entry;}
 for(const key of Object.keys(lock.packages))if(key.includes('@cityline/page-renderer')||key==='../../packages/page-renderer')delete lock.packages[key];
 for(const artifact of release.packages){
  if(!pkg.dependencies[artifact.name])continue;
  const installed=JSON.parse(await readFile(new URL('node_modules/'+artifact.name+'/package.json',root),'utf8'));
  if(installed.version!==artifact.version||!pkg.dependencies[artifact.name].endsWith(artifact.filename))throw Error('Artifact/consumer dependency version mismatch');
  lock.packages['node_modules/'+artifact.name]={name:artifact.name,version:artifact.version,resolved:pkg.dependencies[artifact.name],integrity:artifact.integrity,license:installed.license,...(installed.dependencies?{dependencies:installed.dependencies}:{}),...(installed.peerDependencies?{peerDependencies:installed.peerDependencies}:{})};
 }
 await writeFile(new URL('package-lock.json',base),JSON.stringify(lock,null,2)+'\n');
 console.log((sub||'CMS host')+': local archive integrity and exact package metadata recorded; npm clean-install gate remains unverified');
}
