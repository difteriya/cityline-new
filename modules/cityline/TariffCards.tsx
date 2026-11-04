"use client";
import { useState } from "react";
import { tariffs, type Locale, type Tariff } from "./content";
import {
  addonLabel,
  addonsFor,
  tariffQuote,
  type TariffAddon,
} from "./tariff-addons";
import {
  tvBundleFor,
  selectedTariff,
  formatTariffPrice,
  tariffCardNote,
} from "./tariff-options";
export function TariffCards({
  locale,
  full = false,
  items = tariffs,
  title = "Evin üçün rahat tarifi seç",
  options = [],
  textLocale = locale,
}: {
  locale: Locale;
  full?: boolean;
  items?: readonly Tariff[];
  title?: string;
  options?: readonly TariffAddon[];
  textLocale?: Locale;
}) {
  const [tv, setTv] = useState<Record<string, boolean>>({}),
    [selected, setSelected] = useState<string[]>([]);
  const [chosenOptions, setChosenOptions] = useState<Record<string, string[]>>(
    {},
  );
  const plans = items
    .filter((t) => t.category === "internet")
    .sort((a, b) => a.downloadMbps - b.downloadMbps);
  const compared = plans
    .filter((p) => selected.includes(p.id))
    .map(
      (base) =>
        tariffQuote(
          base,
          selectedTariff(base, Boolean(tv[base.id]), items),
          chosenOptions[base.id] ?? [],
          options,
          textLocale,
        ).tariff,
    )
    .filter((x): x is Tariff => Boolean(x));
  return (
    <section className="cl-tariffs" id="tarifler" lang="az">
      <div className="cl-tariff-layout">
        <div className="cl-tariff-heading">
          <p className="cl-kicker">SİZİN ÜÇÜN TARİFLƏR</p>
          <h2>{title}</h2>
          {!full ? (
            <a href={"/" + locale + "/tarifler"}>Bütün tariflərimiz ↗</a>
          ) : null}
        </div>
        <div className="cl-plan-grid">
          {plans.map((base, i) => {
            const bundle = tvBundleFor(base, items),
              selectedPlan = selectedTariff(base, Boolean(tv[base.id]), items),
              quote = tariffQuote(
                base,
                selectedPlan,
                chosenOptions[base.id] ?? [],
                options,
                textLocale,
              ),
              current = quote.tariff,
              available = addonsFor(base, selectedPlan, options),
              note = tariffCardNote(base, current, locale);
            return (
              <article
                className={"cl-plan" + (i === 0 ? " cl-plan-featured" : "")}
                key={base.id}
                data-tariff-id={current?.id ?? base.id}
                data-revision={current?.revision ?? base.revision}
                data-option-ids={
                  quote.addons.map((o) => o.id).join(",") || undefined
                }
                data-option-revisions={
                  quote.addons.map((o) => o.revision).join(",") || undefined
                }
              >
                <h3>
                  {base.name.replace(/\s+\d+$/, "")}{" "}
                  <strong>{base.downloadMbps}</strong> <small>Mb/s</small>
                </h3>
                <p>{(current ?? base).description.az}</p>
                <div className="cl-plan-options">
                  <label className="cl-option">
                    <span className="cl-tv-icon" aria-hidden="true">
                      TV
                    </span>
                    <span>TV əlavə et</span>
                    <input
                      role="switch"
                      aria-label={`${base.name} — TV əlavə et`}
                      type="checkbox"
                      checked={Boolean(tv[base.id])}
                      disabled={!bundle}
                      onChange={(e) =>
                        setTv((v) => ({ ...v, [base.id]: e.target.checked }))
                      }
                    />
                    <span className="cl-switch-track" aria-hidden="true" />
                  </label>
                  {bundle ? (
                    <p className="cl-plan-detail">
                      {tv[base.id]
                        ? "İnternet + TV paketi"
                        : "Limitsiz fiber-optik internet"}
                    </p>
                  ) : (
                    <p className="cl-plan-detail">
                      TV paketinin qiyməti hazırda mövcud deyil.
                    </p>
                  )}
                  {available.map((option) => (
                    <label className="cl-option" key={option.id}>
                      <span className="cl-tv-icon" aria-hidden="true">
                        +
                      </span>
                      <span>
                        {addonLabel(option, textLocale)}{" "}
                        <small>
                          (+{formatTariffPrice(option.amountMinor)} ₼/ay)
                        </small>
                      </span>
                      <input
                        role="switch"
                        type="checkbox"
                        aria-label={`${base.name} — ${addonLabel(option, textLocale)}`}
                        checked={quote.addons.some((o) => o.id === option.id)}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setChosenOptions((previous) => {
                            const ids = previous[base.id] ?? [];
                            return {
                              ...previous,
                              [base.id]: checked
                                ? [...new Set([...ids, option.id])]
                                : ids.filter((id) => id !== option.id),
                            };
                          });
                        }}
                      />
                      <span className="cl-switch-track" aria-hidden="true" />
                    </label>
                  ))}
                </div>
                <div
                  className="cl-plan-price"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {current ? (
                    <>
                      <strong>{formatTariffPrice(current.amountMinor)}</strong>{" "}
                      <span>₼ / ayda</span>
                    </>
                  ) : (
                    "Qiymət mövcud deyil"
                  )}
                </div>
                <a className="cl-plan-join" href={"/" + locale + "/elaqe"}>
                  İndi qoşul <span aria-hidden="true">↗</span>
                </a>
                <label className="cl-compare">
                  <input
                    type="checkbox"
                    checked={selected.includes(base.id)}
                    disabled={
                      selected.length === 3 && !selected.includes(base.id)
                    }
                    onChange={() =>
                      setSelected((v) =>
                        v.includes(base.id)
                          ? v.filter((id) => id !== base.id)
                          : [...v, base.id],
                      )
                    }
                  />
                  Müqayisəyə əlavə et
                </label>
                {base.condition ? (
                  <small className="cl-condition">{base.condition}</small>
                ) : null}
                {note ? <p className="cl-card-note">{note}</p> : null}
              </article>
            );
          })}
          <article className="cl-plan cl-business-plan">
            <h3>Biznes internet</h3>
            <p>Obyektinizin ehtiyacına uyğun həll</p>
            <div className="cl-plan-options">
              <div className="cl-option">
                Sürət <strong>Obyektə görə seçilir</strong>
              </div>
              <div className="cl-option">
                Qiymət <strong>Fərdi hesablanır</strong>
              </div>
            </div>
            <div className="cl-plan-price">Fərdi təklif</div>
            <a className="cl-plan-join" href={"/" + locale + "/biznes"}>
              Təklif al <span aria-hidden="true">↗</span>
            </a>
          </article>
        </div>
      </div>
      {compared.length ? (
        <div className="cl-comparison">
          <div className="cl-comparison-top">
            <h3>Tariflərin müqayisəsi</h3>
            <button onClick={() => setSelected([])}>Təmizlə ×</button>
          </div>
          <div className="table-scroll">
            <table>
              <caption className="sr-only">
                Seçilmiş tariflər: maksimum 3
              </caption>
              <thead>
                <tr>
                  <th>Tarif</th>
                  {compared.map((t) => (
                    <th key={t.id}>{t.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>İnternet sürəti</th>
                  {compared.map((t) => (
                    <td key={t.id}>{t.downloadMbps} Mbps</td>
                  ))}
                </tr>
                <tr>
                  <th>TV</th>
                  {compared.map((t) => (
                    <td key={t.id}>
                      {t.category === "tv" ? "Daxildir" : "Daxil deyil"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>Aylıq ödəniş</th>
                  {compared.map((t) => (
                    <td key={t.id}>{formatTariffPrice(t.amountMinor)} ₼</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </section>
  );
}
