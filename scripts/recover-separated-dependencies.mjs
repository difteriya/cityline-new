import {readdir,cp,mkdir,lstat,readlink,symlink,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(fileURLToPath(new URL('../',import.meta.url))),parent=resolve(root,'..');
const copies=[['DifIntel','apps/platform-api'],['DifIntel','apps/platform-admin'],['DifCMS','apps/cms-api'],['DifCMS','apps/cms-admin'],['DifCMS','packages/page-builder']];
for(const [name,sub] of copies){
  const src=join(root,sub,'node_modules'),dst=join(parent,name,sub,'node_modules');
  if(!dst.startsWith(join(parent,name)+"\\"))throw Error('Unexpected target');
  await mkdir(dst,{recursive:true});
  for(const item of process.env.VERIFY_ONLY?[]:await readdir(src,{withFileTypes:true})){
    if(item.name==='@cityline'||item.name==='.package-lock.json')continue;
    await cp(join(src,item.name),join(dst,item.name),{recursive:true,force:true,dereference:true});
  }
  const pkg=JSON.parse(await readFile(join(parent,name,sub,'package.json'),'utf8'));
  for(const [dependency,pin] of Object.entries(pkg.dependencies??{})){
    if(!pin.startsWith('file:'))continue;
    const location=join(dst,...dependency.split('/')),target=resolve(parent,name,sub,pin.slice(5));
    if(!target.startsWith(join(parent,name)+"\\"))throw Error('Nonlocal package link');
    try{const info=await lstat(location);if(!info.isSymbolicLink()||resolve(await readlink(location))!==target)throw Error('Unexpected existing local package link')}catch(error){if(error.code!=='ENOENT')throw error;await mkdir(resolve(location,'..'),{recursive:true});await symlink(target,location,'junction')}
  }
  for(const [dependency,pin] of Object.entries({...pkg.dependencies,...pkg.devDependencies})){
    const installed=JSON.parse(await readFile(join(dst,...dependency.split('/'),'package.json'),'utf8'));
    if(!pin.startsWith('file:')&&installed.version!==pin)throw Error('Version mismatch: '+dependency);
  }
  console.log(name+'/'+sub+': independent dependency files recovered; every direct exact version verified');
}
