import {access,cp,mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,join,relative,basename,extname} from 'node:path';
import {createHash} from 'node:crypto';
const source=resolve(fileURLToPath(new URL('../',import.meta.url)));
const allowedParent=resolve(source,'..');
const ignored=new Set(['node_modules','.git','.cache','.npm-cache','.next','dist','library','preview-dist','coverage','test-results','playwright-report','tmp','tsconfig.tsbuildinfo','.test-access.json','cityline-server.ts']);
const hiddenSecrets=name=>name==='.env'||(name.startsWith('.env.')&&name!=='.env.example')||name.endsWith('.local')||name.endsWith('.log')||name.includes('access.json')||name.includes('access.key');
const products=[{name:'DifIntel',scope:'difintel',apps:['platform-api','platform-admin'],packages:['ui'],agents:['02-platform-api.md','03-platform-admin.md']},{name:'DifCMS',scope:'difcms',apps:['cms-api','cms-admin'],packages:['page-builder','page-renderer'],agents:['04-cms-api.md','05-cms-admin.md','06-page-builder.md']}];
const ignore=`node_modules/\ndist/\nlibrary/\n.next/\n.cache/\n.npm-cache/\ncoverage/\npreview-dist/\ntest-results/\nplaywright-report/\n.env\n.env.*\n!.env.example\n*.local\n*.log\n.test-access.json\n*access.json\n*.tsbuildinfo\n`;
for(const product of products){
  const destination=resolve(allowedParent,product.name);
  if(destination!==join(allowedParent,product.name)||destination===source)throw Error('Unexpected destination');
  try{await access(destination);throw Error('Destination already exists: '+destination)}catch(e){if(e.code!=='ENOENT')throw e}
}
for(const product of products){
  const destination=resolve(allowedParent,product.name);
  await mkdir(destination,{recursive:false});
  for(const [category,folders] of [['apps',product.apps],['packages',product.packages]])for(const folder of folders)await cp(join(source,category,folder),join(destination,category,folder),{recursive:true,filter:(path)=>!ignored.has(basename(path))&&!hiddenSecrets(basename(path))});
  for(const folder of ['architecture','contracts','decisions','templates'])await cp(join(source,'docs',folder),join(destination,'docs','reference',folder),{recursive:true});
  await mkdir(join(destination,'docs/history'),{recursive:true});
  for(const file of product.agents)await cp(join(source,'docs/agents',file),join(destination,'docs/history',file));
  const files=[];
  async function normalize(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const p=join(dir,entry.name);if(entry.isDirectory())await normalize(p);else{if(['.ts','.tsx','.json','.mjs','.css','.md','.html'].includes(extname(p))){let text=await readFile(p,'utf8');text=text.replaceAll('@cityline/', '@'+product.scope+'/');await writeFile(p,text);}files.push({path:relative(destination,p).replaceAll('\\','/'),sha256:createHash('sha256').update(await readFile(p)).digest('hex')})}}}
  await normalize(destination);
  await writeFile(join(destination,'.gitignore'),ignore);
  await writeFile(join(destination,'docs/separation-source.json'),JSON.stringify({createdAt:new Date().toISOString(),product:product.name,source,mode:'non-destructive source extraction; dependencies/build output/secrets/dev databases excluded',files},null,2)+'\n');
  await writeFile(join(destination,'AGENTS.md'),`# ${product.name} agent qaydaları\n\nƏvvəl README.md, PROJECT.md və SESSION-HANDOFF.md oxu. Bu, ayrıca məhsul və Git deposudur. Cityline mənbə fayllarına yazma; başqa məhsulun bazasına birbaşa qoşulma. Yalnız pulsuz, kommersiya istifadəsinə uyğun asılılıqlar. Yeni agent və ya başqa sessiyaya mesaj yalnız istifadəçinin ayrıca icazəsi ilə. Sirlər, test hesabları və baza dump-ları Git-ə daxil edilmir. Hər işi uyğun test, kontekst və handoff yeniləməsi ilə tamamla. Öz scope-undan kənar dəyişiklik ehtiyacını sənədləşdir. GitHub push, public repo və VPS deploy bu sessiyanın başlanğıc tapşırığı deyil.\n\nNormativ cari scope PROJECT.md-dir. docs/reference və docs/history əvvəlki ümumi layihədən arayışdır; köhnə qovluq/port/owner statusları cari icra təlimatı deyil.\n`);
  console.log(product.name+': source extracted to '+destination+'; '+files.length+' files.');
}
