import type { RendererExtension } from "@difcms/page-renderer";
import { citylineManifests } from "./blocks";
import {
  tariffs,
  technicalWorks,
  type Tariff,
  type TechnicalWork,
} from "./content";
import { migrationEntries } from "./cms-seed";
import "./cms-preview.css";
import {HomeBlock} from './home-blocks';
import {TariffCards} from './TariffCards';
import {ServicesBlock,TechnicalBlock} from './home-content-blocks';
import {services} from '../../apps/cityline/src/lib/content';
import {tariffAddonsFromEntries} from './tariff-addons';
export interface PreviewEntry {
  id: string;
  slug: string;
  typeKey: string;
  title: { az: string };
  payload: Record<string, unknown>;
}
export interface PreviewData {
  tariffs?: readonly Tariff[];
  technicalWorks?: readonly TechnicalWork[];
  entries?: readonly PreviewEntry[];
}
export function createCitylineExtensions(
  data: PreviewData = {},
): RendererExtension[] {
  return citylineManifests.map((manifest) => ({
    manifest,
    render: ({ section, locale }) => {
      const title =
        section.localizedProps[locale]?.title ??
        section.localizedProps.az?.title;
      const plans = data.tariffs ?? tariffs;
      const entries = data.entries ?? migrationEntries;
      const settings = entries.find(
        (e) => e.typeKey === "cityline.site-settings",
      )?.payload;
      if(['cityline.slider','cityline.marquee','cityline.features','cityline.speedtest','cityline.iptv','cityline.flex-payment'].includes(manifest.type))return <HomeBlock section={section} locale={locale} preview minimumPrice={plans.some(t=>t.category==='internet')?Math.min(...plans.filter(t=>t.category==='internet').map(t=>Number(t.amountMinor)/100)):undefined} maximumSpeed={plans.length?Math.max(...plans.map(t=>t.downloadMbps)):undefined}/>;
      if(manifest.type==='cityline.tariffs')return <TariffCards locale={locale} title={String(title??'')} items={plans} options={tariffAddonsFromEntries(entries)}/>;
      if(manifest.type==='cityline.services') {
        const rows=entries.filter(e=>e.typeKey==='cityline.service').sort((a,b)=>services.findIndex(s=>a.slug.endsWith('/'+s.slug))-services.findIndex(s=>b.slug.endsWith('/'+s.slug))).map(e=>({slug:e.slug,title:e.title.az,icon:services.find(s=>e.slug.endsWith('/'+s.slug))?.icon??'↗',description:String((e.payload.builderPage as {sections:{localizedProps:{az?:{body?:string}}}[]})?.sections[1]?.localizedProps.az?.body??'').slice(0,230)}));
        return <div className="original-site"><div className="home-composition"><ServicesBlock section={section} locale={locale} rows={rows}/></div></div>;
      }
      if(manifest.type==='cityline.technical')return <div className="original-site"><div className="home-composition"><TechnicalBlock title={title} locale={locale} works={data.technicalWorks??technicalWorks}/></div></div>;
      return (
        <section className="cityline-preview" lang="az">
          <p className="cityline-preview-eyebrow">CITYLINE</p>
          <h2>{title}</h2>
          {manifest.type === "cityline.tariffs" ? (
            <div className="cityline-preview-grid">
              {plans
                .filter((t) => t.category === "internet")
                .map((t) => (
                  <article key={t.id} data-revision={t.revision}>
                    <h3>{t.name}</h3>
                    <strong>
                      {t.downloadMbps}
                      <small> Mbps</small>
                    </strong>
                    <p>{t.description.az}</p>
                    <ul>
                      <li>↓ {t.downloadMbps} Mbps yükləmə</li>
                      <li>↑ {t.uploadMbps} Mbps upload</li>
                      <li>Limitsiz istifadə</li>
                    </ul>
                    <h3>
                      {Number(t.amountMinor) / 100} ₼ <small>/ aylıq</small>
                    </h3>
                    <span>İndi qoşul ↗</span>
                  </article>
                ))}
            </div>
          ) : manifest.type === "cityline.services" ? (
            <div className="cityline-preview-grid">
              {entries
                .filter((e) => e.typeKey === "cityline.service")
                .map((e) => (
                  <article key={e.id}>
                    <h3>{e.title.az}</h3>
                    <p>
                      {String(
                        (
                          e.payload.builderPage as {
                            sections: {
                              localizedProps: { az: { body?: string } };
                            }[];
                          }
                        ).sections[1]?.localizedProps.az.body ?? "",
                      ).slice(0, 180)}
                      …
                    </p>
                    <span>Ətraflı ↗</span>
                  </article>
                ))}
            </div>
          ) : manifest.type === "cityline.technical" ? (
            <div>
              {(data.technicalWorks ?? technicalWorks).map((w) => (
                <article key={w.id}>
                  <h3>{w.title}</h3>
                  <p>
                    {w.address} · {w.startDate} — {w.endDate ?? w.note}
                  </p>
                  <p>
                    {w.status === "finished"
                      ? "Tamamlanıb"
                      : w.status === "extended"
                        ? "Müddət uzadılıb"
                        : "Davam edir"}
                  </p>
                </article>
              ))}
            </div>
          ) : manifest.type === "cityline.contact" ? (
            <div>
              <h3>
                {String(settings?.phone ?? "")} ·{" "}
                {String(settings?.mobile ?? "")}
              </h3>
              <p>
                {String(settings?.email ?? "")} ·{" "}
                {String(settings?.support ?? "")}
              </p>
              <p>{String(settings?.address ?? "")}</p>
            </div>
          ) : (
            <div className="cityline-preview-grid">
              {entries
                .filter(
                  (e) =>
                    e.typeKey ===
                    (manifest.type === "cityline.posts"
                      ? "cityline.post"
                      : "cityline.campaign"),
                )
                .map((e) => (
                  <article key={e.id}>
                    <h3>{e.title.az}</h3>
                    <span>Ətraflı oxu ↗</span>
                  </article>
                ))}
            </div>
          )}
        </section>
      );
    },
  }));
}
export const builderExtensions = createCitylineExtensions();
