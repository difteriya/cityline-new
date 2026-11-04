import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePage,coreManifests,type Section} from '@difcms/page-renderer';
import {citylineManifests} from '../../../modules/cityline/blocks.ts';
import {legacyCitylineSlides,activeSlideIndex,citylineSlides,upgradeLegacySlider} from '../../../modules/cityline/slider.ts';
import {createRequire} from 'node:module';
// Use the same host React instance as the project-owned component under test.
const hostRequire=createRequire(new URL('../../../modules/cityline/slider.ts',import.meta.url));
const {createElement}=hostRequire('react');
const {renderToStaticMarkup}=hostRequire('react-dom/server');
import {HomeBlock} from '../../../modules/cityline/home-blocks.tsx';

const legacy:Section={id:'old-slider',type:'cityline.slider',componentVersion:1,props:{image1:'/original/slide-1.jpeg',image2:'/original/slide-2.jpeg',image3:'javascript:alert(1)'},localizedProps:{az:{alt1:'Bir',alt2:'İki'},ru:{alt1:'Один',alt2:''}},visibility:{desktop:true,mobile:true},dataBindings:{}};
test('old slider revisions keep safe image order, stable identity and explicit translated blanks',()=>{
  const before=structuredClone(legacy);
  assert.deepEqual(legacyCitylineSlides(legacy,'ru'),[{id:'legacy-1',src:'/original/slide-1.jpeg',alt:'Один'},{id:'legacy-2',src:'/original/slide-2.jpeg',alt:''}]);
  assert.equal(legacyCitylineSlides(legacy,'en')[0].alt,'Bir');
  assert.deepEqual(legacy,before);
});
test('active slide follows identity through reorder and safely falls back after deletion',()=>{
  const slides=legacyCitylineSlides(legacy,'az');
  assert.equal(activeSlideIndex(slides,'legacy-2'),1);
  assert.equal(activeSlideIndex([...slides].reverse(),'legacy-2'),0);
  assert.equal(activeSlideIndex(slides.slice(0,1),'legacy-2'),0);
  assert.equal(activeSlideIndex([],null),0);
});
test('legacy conversion is stable and preserves all locales without keeping stale legacy references',()=>{
  const converted=upgradeLegacySlider(legacy);
  assert.deepEqual(upgradeLegacySlider(converted),converted);
  for(const locale of ['az','ru','en'] as const){
    assert.deepEqual(citylineSlides(converted,locale).map(({src,alt})=>({src,alt})),legacyCitylineSlides(legacy,locale).map(({src,alt})=>({src,alt})));
  }
  assert.equal(converted.props.image1,undefined);
  assert.equal(converted.localizedProps.az?.alt1,undefined);
  assert.equal(legacy.props.image1,'/original/slide-1.jpeg');
});
test('new slide collections support more than four, duplicate images, reorder and explicit empty state',()=>{
  const upgraded=upgradeLegacySlider(legacy);
  const slides=upgraded.props.slides as {id:string;image:string}[];
  const extras=[3,4,5,6].map(n=>({id:`00000007-0000-4000-8000-${String(n).padStart(12,'0')}`,image:'/original/slide-1.jpeg'}));
  const withMany={...upgraded,props:{...upgraded.props,slides:[...slides,...extras]}};
  assert.equal(citylineSlides(withMany,'az').length,6);
  const reversed={...withMany,props:{...withMany.props,slides:[...slides].reverse()}};
  assert.deepEqual(citylineSlides(reversed,'ru').map(s=>s.alt),['','Один']);
  assert.deepEqual(citylineSlides({...legacy,props:{...legacy.props,slides:[]}},'az'),[]);
});
test('empty and single-image sliders preserve the page heading without unusable navigation',()=>{
  for(const props of [{},{image1:'/original/slide-1.jpeg'}]){
    const section={...legacy,props,localizedProps:{az:{title:'Ana səhifə'}}};
    const html=renderToStaticMarkup(createElement(HomeBlock,{section,locale:'az',preview:true}));
    assert.equal((html.match(/<h1\b/g)??[]).length,1);
    assert.ok(html.includes('Ana səhifə'));
    assert.doesNotMatch(html,/Əvvəlki slayd|Növbəti slayd|Slaydları başlat/);
  }
});
test('Cityline manifest accepts old revisions and empty lists, but rejects duplicate IDs and more than twenty slides',()=>{
  const section:Section={...legacy,id:'00000007-0000-4000-8000-000000000001',props:{image1:'/original/slide-1.jpeg'},localizedProps:{az:{title:'Ana səhifə',alt1:'Bir'}}};
  const report=(s:Section)=>validatePage({builderSchemaVersion:1,pageId:section.id,sections:[s]},[...coreManifests,...citylineManifests]);
  assert.equal(report(section).canPublish,true);
  const upgraded=upgradeLegacySlider(section);
  assert.equal(report({...upgraded,props:{slides:[]},localizedProps:{az:{title:'Ana səhifə',slides:'{}'}}}).canPublish,true);
  const item=(upgraded.props.slides as {id:string;image:string}[])[0];
  assert.equal(report({...upgraded,props:{slides:[item,item]}}).canPublish,false);
  const tooMany=Array.from({length:21},(_,n)=>({...item,id:`00000007-0000-4000-8000-${String(n+100).padStart(12,'0')}`}));
  assert.equal(report({...upgraded,props:{slides:tooMany}}).canPublish,false);
});
