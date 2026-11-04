"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Section, Locale } from "@difcms/page-renderer";
import { safeHref } from "@difcms/page-renderer";
import {citylineSlides,activeSlideIndex} from './slider';
import {ServiceIcon} from './service-icons';
export interface HomeBlockProps {
  section: Section;
  locale: Locale;
  pathPrefix?: string;
  minimumPrice?: number;
  maximumSpeed?: number;
  preview?: boolean;
}
const media = (value: string) =>
  Boolean(
    value &&
    ((value.startsWith("/") && !value.startsWith("//")) ||
      value.startsWith("https://")) &&
    safeHref(value),
  );
export function HomeBlock({
  section,
  locale,
  pathPrefix = "/az",
  minimumPrice,
  maximumSpeed,
  preview = false,
}: HomeBlockProps) {
  const local =
    section.localizedProps[locale] ?? section.localizedProps.az ?? {};
  const text = (key: string) =>
    String(local[key] ?? section.localizedProps.az?.[key] ?? "");
  const prop = (key: string) => String(section.props[key] ?? "");
  const image = (key: string, alt: string, className = "") =>
    media(prop(key)) ? (
      <img
        className={className}
        src={prop(key)}
        alt={alt}
        width="738"
        height="499"
        loading="lazy"
      />
    ) : null;
  const price =
    minimumPrice !== undefined ? (
      <>
        {minimumPrice}{" "}
        <span>
          AZN<small>/ aylıq</small>
        </span>
      </>
    ) : (
      <>—</>
    );
  if (section.type === "cityline.slider")
    return <HomeSlider section={section} locale={locale} preview={preview} />;
  if (section.type === "cityline.marquee")
    return (
      <div className="cl-marquee" role="region" aria-label={text("title")}>
        <div aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span key={n}>
              {text("title")}
              <i className="cl-marquee-symbol"><ServiceIcon slug="internet-xidmeti"/></i>
            </span>
          ))}
        </div>
      </div>
    );
  if (section.type === "cityline.features")
    return (
      <section className="cl-home-block cl-features">
        <div className="cl-container cl-split">
          <div>
            <p className="cl-kicker">{text("eyebrow")}</p>
            <h2>{text("title")}</h2>
            <p>{text("body")}</p>
            <ul className="cl-checks">
              {[1, 2, 3].map((n) => (
                <li key={n}>{text("item" + n)}</li>
              ))}
            </ul>
            <div className="cl-starting">
              <span>{text("priceLabel")}</span>
              <strong>{price}</strong>
            </div>
            <a className="cl-button" href={pathPrefix + "/tarifler"}>
              {text("linkLabel")}
            </a>
          </div>
          {image("image", text("alt"), "cl-feature-image")}
        </div>
      </section>
    );
  if (section.type === "cityline.speedtest")
    return (
      <section className="cl-home-block cl-speedtest">
        <div className="cl-container cl-split">
          <SpeedTest label={text("testLabel")} preview={preview} />
          <div>
            <p className="cl-kicker">{text("eyebrow")}</p>
            <h2>
              {text("title").replace("{speed}", String(maximumSpeed ?? "—"))}
            </h2>
            <p>{text("body")}</p>
            <a className="cl-button" href={pathPrefix + "/tarifler"}>
              {text("linkLabel")}
            </a>
          </div>
        </div>
      </section>
    );
  if (section.type === "cityline.iptv")
    return (
      <section className="cl-home-block cl-iptv">
        <div className="cl-container cl-split">
          <div className="cl-iptv-art">
            {image("image", text("alt"))}
            <img
              className="cl-iptv-mini"
              src="/original/iptv-small.webp"
              alt=""
              width="170"
              height="153"
              loading="lazy"
            />
          </div>
          <div>
            <p className="cl-kicker">{text("eyebrow")}</p>
            <h2>{text("title")}</h2>
            <p>{text("subtitle")}</p>
            <p>{text("body")}</p>
            <ul className="cl-checks">
              <li>{text("item1")}</li>
              <li>{text("item2")}</li>
            </ul>
            <a className="cl-button" href={pathPrefix + "/tarifler"}>
              {text("linkLabel")}
            </a>
          </div>
        </div>
      </section>
    );
  if (section.type === "cityline.flex-payment")
    return (
      <section className="cl-home-block cl-payment">
        <div className="cl-container cl-split">
          <div>
            <p className="cl-kicker">{text("eyebrow")}</p>
            <h2>{text("title")}</h2>
            <p>{text("body")}</p>
            <h3>{text("subtitle")}</h3>
            <a className="cl-button" href={pathPrefix + "/tarifler"}>
              {text("allLabel")}
            </a>
          </div>
          <div className="cl-payment-card">
            <div>
              <span>{text("priceLabel")}</span>
              <strong>{price}</strong>
              <span>Cityline</span>
              <h3>{text("cardTitle")}</h3>
              <a className="cl-button" href={pathPrefix + "/about-us"}>
                {text("linkLabel")} ↗
              </a>
            </div>
            {image("image", text("alt"))}
          </div>
        </div>
      </section>
    );
  return null;
}
function HomeSlider({
  section,
  locale,
  preview,
}: {
  section: Section;
  locale: Locale;
  preview: boolean;
}) {
  const [activeId, setActiveId] = useState<string|null>(null),
    [paused, setPaused] = useState(preview);
  const ref = useRef<HTMLDivElement>(null);
  const text = (k: string) =>
    String(
      section.localizedProps[locale]?.[k] ??
        section.localizedProps.az?.[k] ??
        "",
    );
  const slides = useMemo(()=>citylineSlides(section,locale),[section,locale]);
  const index = activeSlideIndex(slides,activeId);
  useEffect(() => {
    if (
      paused ||
      slides.length < 2 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => setActiveId(id=>slides[(activeSlideIndex(slides,id)+1)%slides.length].id),
      5000,
    );
    return () => clearInterval(timer);
  }, [paused, slides]);
  const move = (index: number) => {
    setPaused(true);
    if(slides.length)setActiveId(slides[(index + slides.length) % slides.length].id);
  };
  return (
    <section
      className="cl-slider"
      aria-roledescription="slayder"
      aria-label="Cityline kampaniyaları"
      ref={ref}
      onFocus={() => setPaused(true)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => !preview && setPaused(false)}
    >
      <div className="cl-slides">
        {slides.map((s, i) => (
          <div
            key={s.id}
            className={"cl-slide" + (i === index ? " is-active" : "")}
            aria-hidden={i !== index}
          >
            <img
              src={s.src}
              alt={s.alt}
              width="2560"
              height="1440"
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
            />
            {i === 0 ? (
              <div className="cl-slide-copy">
                <p>{text("eyebrow")}</p>
                <h1>{text("title")}</h1>
                <span>{text("body")}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      {slides.length===0?<div className="cl-slide-copy"><p>{text('eyebrow')}</p><h1>{text('title')}</h1><span>{text('body')}</span></div>:null}
      {slides.length > 1 ? (
        <>
          <button
            className="cl-slide-prev"
            aria-label="Əvvəlki slayd"
            onClick={() => move(index - 1)}
          >
            ‹
          </button>
          <button
            className="cl-slide-next"
            aria-label="Növbəti slayd"
            onClick={() => move(index + 1)}
          >
            ›
          </button>
          <div className="cl-slide-dots">
            {slides.map((s, i) => (
              <button
                key={s.id}
                aria-label={`${i + 1}-ci slayd`}
                aria-pressed={i === index}
                onClick={() => move(i)}
              />
            ))}
            <button
              className="cl-slide-pause"
              aria-label={paused ? "Slaydları başlat" : "Slaydları dayandır"}
              onClick={() => setPaused((v) => !v)}
            >
              {paused ? "▶" : "Ⅱ"}
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
function SpeedTest({ label, preview }: { label: string; preview: boolean }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="cl-speed-panel">
      {loaded && !preview ? (
        <iframe
          src="https://cityline11.speedtestcustom.com/"
          title="Cityline internet sürət testi"
          loading="lazy"
          allowFullScreen
        />
      ) : (
        <div>
          <p>Test your internet speed</p>
          <button
            onClick={() => !preview && setLoaded(true)}
            disabled={preview}
            aria-label={label || "İnternet sürət testini aç"}
          >
            GO
          </button>
          <p>{label}</p>
        </div>
      )}
    </div>
  );
}
