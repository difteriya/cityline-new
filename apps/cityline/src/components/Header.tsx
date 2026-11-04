"use client";
import type { SiteSettings } from "../lib/repository";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { contact, labels, nav, locales, canonicalPath } from "../lib/content";
import type { Locale } from "../../../../modules/cityline/content";
const campaigns = [
  ["tarifler", "Əsas Tariflər"],
  ["tarif/gələcəyə-aparan-xətt", "Tələbə Xətti"],
  ["tarif/dost-xətti-2", "Dost Xətti"],
  ["tarif/qaygi-xətti", "Qayğı Xətti"],
  ["tarif/smart-home", "Smart Home"],
];
function Flag({ locale }: { locale: Locale }) {
  return <svg className="cl-flag" viewBox="0 0 24 16" aria-hidden="true">
    {locale === "az" ? <>
      <path fill="#00b5e2" d="M0 0h24v16H0z" /><path fill="#ef3340" d="M0 5.33h24v5.34H0z" /><path fill="#509e2f" d="M0 10.67h24V16H0z" />
      <circle cx="11" cy="8" r="2.2" fill="white" /><circle cx="11.7" cy="8" r="1.8" fill="#ef3340" />
      <path fill="white" d="m15 5.9.4 1.1 1.1-.5-.5 1.1 1.1.4-1.1.4.5 1.1-1.1-.5-.4 1.1-.4-1.1-1.1.5.5-1.1-1.1-.4 1.1-.4-.5-1.1 1.1.5z" />
    </> : locale === "ru" ? <>
      <path fill="white" d="M0 0h24v16H0z" /><path fill="#0039a6" d="M0 5.33h24v5.34H0z" /><path fill="#d52b1e" d="M0 10.67h24V16H0z" />
    </> : <>
      <path fill="#012169" d="M0 0h24v16H0z" /><path stroke="white" strokeWidth="4" d="m0 0 24 16M24 0 0 16" /><path stroke="#c8102e" strokeWidth="1.5" d="m0 0 24 16M24 0 0 16" /><path stroke="white" strokeWidth="6" d="M12 0v16M0 8h24" /><path stroke="#c8102e" strokeWidth="3" d="M12 0v16M0 8h24" />
    </>}
  </svg>;
}
export function Header({
  locale,
  path,
  settings = contact,
}: {
  locale: Locale;
  path: string;
  settings?: SiteSettings;
}) {
  const [open, setOpen] = useState(false),
    [tariffOpen, setTariffOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const updateScrolled = () => setScrolled(window.scrollY > 44);
    updateScrolled();
    window.addEventListener("scroll", updateScrolled, { passive: true });
    return () => window.removeEventListener("scroll", updateScrolled);
  }, []);
  const l = labels[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const languagePicker = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (languagePicker.current && !languagePicker.current.contains(event.target as Node)) languagePicker.current.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  useEffect(() => {
    if (!open) return;
    const panel = dialog.current;
    const previousOverflow = document.body.style.overflow;
    panel?.showModal();
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 992px)");
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      panel?.close();
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);
  const business = path === "biznes" || path.startsWith("biznes/");
  const audience = {
    az: { family: "Ailə üçün", business: "Biznes üçün", offer: "Təklif al" },
    ru: { family: "Для семьи", business: "Для бизнеса", offer: "Получить предложение" },
    en: { family: "For families", business: "For business", offer: "Get an offer" },
  }[locale];
  const format = (number: string) =>
    number.replace(/^\+994(\d{2})(\d{3})(\d{2})(\d{2})$/, "0$1 $2-$3-$4");
  const menu = [...nav].sort(
    (a, b) =>
      ["xidmetler", "tarifler", "about-us", "elaqe", "blog"].indexOf(a[0]) -
      ["xidmetler", "tarifler", "about-us", "elaqe", "blog"].indexOf(b[0]),
  );
  return (
    <>
      <div className="cl-utility">
        <div className="cl-container">
          <nav className="cl-audience" aria-label="Xidmət istiqaməti">
            <Link href={`/${locale}`} aria-current={!business ? "page" : undefined} onClick={() => setOpen(false)}>{audience.family}</Link>
            <Link href={`/${locale}/biznes`} aria-current={business ? "page" : undefined} onClick={() => setOpen(false)}>{audience.business}</Link>
          </nav>
          <a href={"tel:" + settings.phone}>
            ☎ &nbsp; Tel: {format(settings.phone)}
          </a>
          {settings.payment ? (
            <a
              className="cl-utility-button"
              href={settings.payment}
              target="_blank"
              rel="noopener noreferrer"
            >
              Online ödəmə
            </a>
          ) : (
            <button
              className="cl-utility-button"
              disabled
              title="Ödəniş keçidi təsdiqləndikdən sonra aktivləşəcək"
            >
              Online ödəmə
            </button>
          )}
          <a
            className="cl-utility-button"
            href={settings.account}
            target="_blank"
            rel="noopener noreferrer"
          >
            {l.account}
          </a>
        </div>
      </div>
      <header className={"cl-header" + (!path ? " cl-header-overlay" : "") + (scrolled ? " cl-header-scrolled" : "")}>
        <div className="cl-container cl-header-inner">
          <Link
            className="cl-logo"
            href={"/" + locale}
            aria-label="Cityline — ana səhifə"
          >
            <img src="/brand/logo.svg" alt="Cityline" width="105" height="67" />
          </Link>
          <nav className="cl-nav" aria-label="Əsas naviqasiya">
            {business ? <>
              <Link href={`/${locale}/biznes`} aria-current="page">{audience.business}</Link>
              <Link href={`/${locale}/xidmetler`}>{l.services}</Link>
              <Link href={`/${locale}/blog`}>{l.blog}</Link>
              <Link className="cl-business-cta" href={`/${locale}/elaqe`}>{audience.offer} ↗</Link>
            </> : menu.map(([slug, key]) =>
              slug === "tarifler" ? (
                <div
                  className={"cl-nav-item" + (tariffOpen ? " is-open" : "")}
                  key={slug}
                >
                  <Link
                    href={"/" + locale + "/" + slug}
                    aria-current={path === slug ? "page" : undefined}
                  >
                    {l[key]}
                  </Link>
                  <button
                    aria-expanded={tariffOpen}
                    aria-controls="tariff-menu"
                    aria-label="Tariflər alt menyusu"
                    onClick={() => setTariffOpen((v) => !v)}
                  >
                    ▾
                  </button>
                  <div id="tariff-menu" className="cl-dropdown">
                    {campaigns.map(([slug, label]) => (
                      <Link
                        href={"/" + locale + "/" + slug}
                        key={slug}
                        onClick={() => setTariffOpen(false)}
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Link
                  key={slug}
                  href={"/" + locale + "/" + slug}
                  aria-current={path === slug ? "page" : undefined}
                >
                  {key === "blog" && locale === "az" ? "Blog" : l[key]}
                </Link>
              ),
            )}
          </nav>
          <div className="cl-header-actions">
            <Link className="cl-mobile-cta" href={`/${locale}/elaqe`}>{l.contact}</Link>
            <details ref={languagePicker} className="cl-language-select" onKeyDown={event => {
              if (event.key === "Escape" && languagePicker.current) {
                languagePicker.current.open = false;
                languagePicker.current.querySelector("summary")?.focus();
              }
            }}>
              <summary aria-label={`Dil seçimi — ${locale.toUpperCase()}`}><Flag locale={locale} />{locale.toUpperCase()}<span aria-hidden="true">⌄</span></summary>
              <nav className="cl-language-options" aria-label="Dil seçimi">
              {locales.map((x) => (
                <Link
                  key={x}
                  lang={x}
                  href={canonicalPath(path, x)}
                  aria-current={x === locale ? "page" : undefined}
                  onClick={() => { if (languagePicker.current) languagePicker.current.open = false; }}
                >
                  <Flag locale={x} />{x.toUpperCase()}<span>{{az:"Azərbaycan",ru:"Русский",en:"English"}[x]}</span>
                </Link>
              ))}
              </nav>
            </details>
            <button
              className="cl-menu-toggle"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={l.menu}
              aria-haspopup="dialog"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "✕" : "☰"}
            </button>
          </div>
        </div>
        <dialog ref={dialog} className="cl-mobile-panel" id="mobile-nav" aria-label={l.menu}
          onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
          <div className="cl-mobile-panel-inner">
            <div className="cl-mobile-top">
              <Link className="cl-mobile-logo" href={`/${locale}`} onClick={() => setOpen(false)} aria-label="Cityline">
                <img src="/brand/logo.svg" alt="Cityline" width="91" height="58" />
              </Link>
              <Link className="cl-mobile-cta" href={`/${locale}/elaqe`} onClick={() => setOpen(false)}>{l.contact}</Link>
              <button className="cl-mobile-close" autoFocus onClick={() => setOpen(false)} aria-label={{az:"Menyunu bağla",ru:"Закрыть меню",en:"Close menu"}[locale]}>×</button>
            </div>
            <nav className="cl-mobile-audience" aria-label="Xidmət istiqaməti">
              <Link href={`/${locale}`} aria-current={!business ? "page" : undefined} onClick={() => setOpen(false)}>{audience.family}</Link>
              <Link href={`/${locale}/biznes`} aria-current={business ? "page" : undefined} onClick={() => setOpen(false)}>{audience.business}</Link>
            </nav>
            <nav className="cl-mobile-links" aria-label="Mobil naviqasiya">
            {business ? <>
              <Link href={`/${locale}/xidmetler`} onClick={() => setOpen(false)}>{l.services}</Link>
              <Link href={`/${locale}/blog`} onClick={() => setOpen(false)}>{l.blog}</Link>
              <Link href={`/${locale}/elaqe`} onClick={() => setOpen(false)}>{l.contact}</Link>
            </> : menu.map(([slug, key]) =>
              slug === "tarifler" ? (
                <details key={slug}>
                  <summary>{l[key]}</summary>
                  <div>
                    {campaigns.map(([slug, label]) => (
                      <Link
                        key={slug}
                        href={"/" + locale + "/" + slug}
                        onClick={() => setOpen(false)}
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                </details>
              ) : (
                <Link
                  key={slug}
                  href={"/" + locale + "/" + slug}
                  onClick={() => setOpen(false)}
                >
                  {key === "blog" && locale === "az" ? "Blog" : l[key]}
                </Link>
              ),
            )}
            </nav>
            <div className="cl-mobile-footer">
              <div className="cl-mobile-meta">
                <nav className="cl-mobile-languages" aria-label="Dil seçimi">
                  {locales.map(x => <Link key={x} lang={x} href={canonicalPath(path,x)} aria-current={x === locale ? "page" : undefined} onClick={() => setOpen(false)}>{x.toUpperCase()}</Link>)}
                </nav>
                <a className="cl-mobile-phone" href={`tel:${settings.phone}`}>{format(settings.phone)}</a>
              </div>
              <a className="cl-mobile-account" href={settings.account} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>{l.account} ↗</a>
            </div>
          </div>
        </dialog>
      </header>
    </>
  );
}
