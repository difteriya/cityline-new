import type {Section} from '@difcms/page-renderer';
import type {Locale,TechnicalWork} from './content';
import {ServiceIcon} from './service-icons';
export interface ServiceRow {slug:string;title:string;description:string;icon:string}
export function ServicesBlock({section,locale,routeLocale=locale,rows}:{section:Section;locale:Locale;routeLocale?:Locale;rows:ServiceRow[]}) {
  const local=section.localizedProps[locale]??section.localizedProps.az??{};
  return <section className="service-section" lang="az">
    <div className="section-top"><div><p className="eyebrow">Xidmətlərimiz</p><h2>{local.title??section.localizedProps.az?.title}</h2></div><a className="text-link" href={`/${routeLocale}/xidmetler`}>Bütün xidmətlər ↗</a></div>
    <div className="service-grid">{rows.map((s,i)=><a className="service-card" key={s.slug} href={`/${routeLocale}/${s.slug}`}><span className="service-icon" aria-hidden="true"><ServiceIcon slug={s.slug}/></span><span className="index">0{i+1}</span><h3>{s.title}</h3><p>{local['summary'+(i+1)]??section.localizedProps.az?.['summary'+(i+1)]??s.description}</p><span className="text-link">Ətraflı ↗</span></a>)}</div>
  </section>;
}
export function TechnicalBlock({title,locale,works}:{title?:string|null;locale:Locale;works:readonly TechnicalWork[]}) {
  const date=(v:string)=>v.split('-').reverse().join('.');
  return <section className="technical-section" lang="az">
    <div className="section-top"><div><p className="eyebrow">ŞƏBƏKƏDƏN MƏLUMAT</p><h2>{title}</h2></div><a className="text-link" href={`/${locale}/texniki-isler`}>Bütün məlumatlar ↗</a></div>
    <div className="technical-list">{works.map(w=><article key={w.id}><span className={`status ${w.status}`}>{w.status==='finished'?'Tamamlanıb':w.status==='extended'?'Müddət uzadılıb':'Davam edir'}</span><div><h3>{w.title}</h3><p>{w.address}</p></div><p className="technical-date">{date(w.startDate)} — {w.endDate?date(w.endDate):w.note}</p></article>)}</div>
  </section>;
}
