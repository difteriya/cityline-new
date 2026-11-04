import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {PageRenderer, type Page, type Section, type RendererExtension} from '@difcms/page-renderer';
import {citylineManifests} from '../../../modules/cityline/blocks.ts';
import {HomeBlock} from '../../../modules/cityline/home-blocks.tsx';
import {TariffCards} from '../../../modules/cityline/TariffCards.tsx';
import {fixturePage,type BuilderPage} from '../../../modules/cityline/cms-seed.ts';
import {tariffs} from '../../../modules/cityline/content.ts';

const hostRequire=createRequire(new URL('../../../modules/cityline/slider.ts',import.meta.url));
const {createElement}=hostRequire('react');
const {renderToStaticMarkup}=hostRequire('react-dom/server');
const home=()=>structuredClone(fixturePage('')!.payload.builderPage) as BuilderPage;
const extensions:RendererExtension[]=citylineManifests.map(manifest=>({manifest,render:({section,locale})=>
  section.type==='cityline.tariffs'
    ?createElement(TariffCards,{locale,items:tariffs,title:section.localizedProps.az?.title??''})
    :createElement(HomeBlock,{section,locale,preview:true})}));
const render=(sections:Section[])=>renderToStaticMarkup(createElement(PageRenderer,{page:{builderSchemaVersion:1,pageId:home().pageId,sections} as Page,locale:'az',localeApproved:true,extensions}));

test('module CSS scopes real Cityline slider output once without changing its slide content',()=>{
  const slider=home().sections.find(s=>s.type==='cityline.slider')!;
  const plain=render([slider]);
  const styled=render([{...slider,customCSS:'.cl-slider { outline: 4px solid #ff7a00; outline-offset: -4px; }'}]);
  assert.equal((styled.match(/data-difcms-boundary=/g)??[]).length,1);
  assert.equal((styled.match(/<div data-difcms-style=/g)??[]).length,1);
  assert.ok(styled.includes(slider.id));
  assert.match(styled,/<style[\s>]/);
  assert.equal((styled.match(/<h1\b/g)??[]).length,1);
  assert.equal((styled.match(/class="cl-slide(?: is-active)?"/g)??[]).length,(plain.match(/class="cl-slide(?: is-active)?"/g)??[]).length);
  assert.equal(render([{...slider,customCSS:''}]),plain,'cleared CSS preserves legacy host markup');
});

test('tariff module styles leave neighbouring Cityline modules and real tariff prices intact',()=>{
  const sections=home().sections;
  const slider=sections.find(s=>s.type==='cityline.slider')!;
  const plans=sections.find(s=>s.type==='cityline.tariffs')!;
  const neighbour=render([slider]);
  const html=render([slider,{...plans,customCSS:'h2 { color: #176e5e; }'}]);
  assert.equal((html.match(/data-difcms-boundary=/g)??[]).length,1);
  assert.ok(html.includes(neighbour.replace(/^<div[^>]*>/,'').replace(/<\/div>$/,'')));
  assert.ok(html.includes('25'));
  assert.ok(html.includes('30'));
  assert.ok(html.includes('45'));
  assert.doesNotMatch(html,new RegExp(`data-difcms-boundary="${slider.id}"`));
});

test('core hero and Cityline custom sections use the same opt-in CSS contract',()=>{
  const page=structuredClone(fixturePage('xidmetler')!.payload.builderPage) as BuilderPage;
  const hero=page.sections.find(s=>s.type==='hero')!;
  const html=render([{...hero,customCSS:':scope { background-color: #f5f5f5; } h1 { color: #176e5e; }'}]);
  assert.equal((html.match(/data-difcms-boundary=/g)??[]).length,1);
  assert.equal((html.match(/<h1\b/g)??[]).length,1);
  assert.ok(html.includes(hero.localizedProps.az.title));
});
