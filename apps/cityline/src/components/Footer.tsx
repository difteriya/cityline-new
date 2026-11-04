import type { SiteSettings } from "../lib/repository";
import Link from "next/link";
import { contact, labels, services } from "../lib/content";
import type { Locale } from "../../../../modules/cityline/content";
export function Footer({
  locale,
  settings,
}: {
  locale: Locale;
  settings: SiteSettings;
}) {
  return (
    <footer className="cl-footer">
      <div className="cl-container cl-footer-grid">
        <div>
          <Link href={"/" + locale}>
            <img
              className="cl-footer-logo"
              src="/brand/logo.svg"
              width="223"
              height="142"
              alt="Cityline"
            />
          </Link>
          <p>
            Cityline müştərilərinin həm yaşayış, həm də kommersiya məqsədləri
            üçün fasiləsiz internet xidmətlərindən istifadə etmələrini təmin
            edir.
          </p>
          <div className="cl-social">
            {settings.facebook ? (
              <a
                href={settings.facebook}
                target="_blank"
                rel="noopener noreferrer"
              >
                Facebook
              </a>
            ) : null}
            {settings.instagram ? (
              <a
                href={settings.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                Instagram
              </a>
            ) : null}
          </div>
        </div>
        <div>
          <h2>{labels[locale].services}</h2>
          {services.map((s) => (
            <Link href={"/" + locale + "/xidmetlerimiz/" + s.slug} key={s.slug}>
              {s.title}
            </Link>
          ))}
        </div>
        <div>
          <h2>Vacib keçidlər</h2>
          <a href={settings.account} target="_blank" rel="noopener noreferrer">
            {labels[locale].account}
          </a>
          {settings.payment ? (
            <a
              href={settings.payment}
              target="_blank"
              rel="noopener noreferrer"
            >
              Onlayn ödəmə
            </a>
          ) : (
            <span
              className="cl-unavailable-link"
              title="Keçid təsdiqlənməlidir"
            >
              Onlayn ödəmə
            </span>
          )}
          {settings.audit ? (
            <a href={settings.audit} target="_blank" rel="noopener noreferrer">
              Audit rəyi
            </a>
          ) : null}
          {settings.complaint ? (
            <a
              href={settings.complaint}
              target="_blank"
              rel="noopener noreferrer"
            >
              E-şikayət
            </a>
          ) : null}
        </div>
        <div>
          <h2>{labels[locale].contact}</h2>
          <a href={"tel:" + settings.phone}>
            {settings.phone}
            <small>(şəhər telefonlarından)</small>
          </a>
          <a href={"tel:" + settings.mobile}>
            {settings.mobile}
            <small>(mobil telefonlardan)</small>
          </a>
        </div>
      </div>
      <div className="cl-container cl-footer-bottom">
        <span>© Cityline.az – Bütün hüquqlar qorunur.</span>
        <span>
          Made by{" "}
          <a
            href="https://xudiyev.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            xudiyev.com
          </a>
        </span>
      </div>
    </footer>
  );
}
