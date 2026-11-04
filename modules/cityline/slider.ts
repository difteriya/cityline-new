import {safeImageSrc,readRepeatableItems,resolveRepeatableField,type Section,type Locale} from '@difcms/page-renderer';

export interface CitylineSlide {id:string;src:string;alt:string}

export function legacySlideId(sectionId:string,slot:number):string{
  let hash=2166136261;
  for(const c of `cityline-slide:${sectionId}:${slot}`)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return `00000007-0000-4000-8000-${(hash>>>0).toString(16).padStart(12,'0')}`;
}

/** Read old saved revisions without changing their JSON or losing translated alt text. */
export function legacyCitylineSlides(section:Section,locale:Locale):CitylineSlide[]{
  return [1,2,3,4].map(n=>({
    id:`legacy-${n}`,
    src:typeof section.props['image'+n]==='string'?section.props['image'+n] as string:'',
    alt:section.localizedProps[locale]?.['alt'+n]??section.localizedProps.az?.['alt'+n]??'',
  })).filter(slide=>safeImageSrc(slide.src));
}

export function citylineSlides(section:Section,locale:Locale):CitylineSlide[]{
  if(!Object.hasOwn(section.props,'slides'))return legacyCitylineSlides(section,locale);
  return readRepeatableItems(section,'slides').flatMap(item=>{
    if(typeof item.image!=='string'||!safeImageSrc(item.image))return [];
    return [{id:item.id,src:item.image,alt:resolveRepeatableField(section,'slides',item.id,'alt',locale).value}];
  });
}

/** Explicit host migration only; an empty new collection must never resurrect legacy images. */
export function upgradeLegacySlider(section:Section):Section{
  if(Object.hasOwn(section.props,'slides'))return structuredClone(section);
  const next=structuredClone(section);
  const slots=[1,2,3,4].filter(n=>typeof section.props['image'+n]==='string'&&safeImageSrc(section.props['image'+n] as string));
  next.props.slides=slots.map(n=>({id:legacySlideId(section.id,n),image:section.props['image'+n]}));
  for(const n of [1,2,3,4])delete next.props['image'+n];
  for(const locale of ['az','ru','en'] as const){
    const fields=next.localizedProps[locale];if(!fields)continue;
    const map:Record<string,{alt:string|null}>={};
    for(const n of slots){const alt=fields['alt'+n];if(alt!==undefined)map[legacySlideId(section.id,n)]={alt};}
    fields.slides=JSON.stringify(map);
    for(const n of [1,2,3,4])delete fields['alt'+n];
  }
  return next;
}

/** Preserve the viewed item when an editor reorders the list; deletion selects the first. */
export function activeSlideIndex(slides:readonly CitylineSlide[],id:string|null):number{
  return Math.max(0,slides.findIndex(slide=>slide.id===id));
}
