import { resolveField, safeHref, type Section, type Locale } from "./model.js";
const media = (value: unknown): value is string =>
  typeof value === "string" &&
  safeHref(value) &&
  (/^https:\/\//i.test(value) || /^\/(?!\/)/.test(value));
const number = (value: unknown, min: number, max: number, fallback: number) =>
  Number.isFinite(Number(value))
    ? Math.min(max, Math.max(min, Number(value)))
    : fallback;
export function WidgetView({
  section: s,
  locale,
}: {
  section: Section;
  locale: Locale;
}) {
  const field = (key: string) => resolveField(s, key, locale).value;
  const image = (key = "src", alt = "alt") =>
    media(s.props[key]) ? (
      <img
        src={s.props[key] as string}
        alt={field(alt)}
        loading="lazy"
        decoding="async"
        width={1200}
        height={800}
      />
    ) : (
      <div
        className="pr-image-empty"
        role="img"
        aria-label={field(alt) || "Şəkil əlavə edilməyib"}
      >
        Şəkil ünvanını daxil edin
      </div>
    );
  switch (s.type) {
    case "heading":
      return <h2>{field("title")}</h2>;
    case "image":
      return (
        <figure>
          {image()}
          {field("caption") ? (
            <figcaption>{field("caption")}</figcaption>
          ) : null}
        </figure>
      );
    case "video":
      return (
        <figure>
          <figcaption>{field("title")}</figcaption>
          {media(s.props.src) ? (
            <video
              controls
              preload="none"
              aria-label={field("title")}
              src={s.props.src}
            />
          ) : (
            <p>Video ünvanı əlavə edilməyib.</p>
          )}
        </figure>
      );
    case "audio":
      return (
        <figure>
          <figcaption>{field("title")}</figcaption>
          {media(s.props.src) ? (
            <audio
              controls
              preload="none"
              aria-label={field("title")}
              src={s.props.src}
            />
          ) : (
            <p>Audio ünvanı əlavə edilməyib.</p>
          )}
        </figure>
      );
    case "button":
      return typeof s.props.href === "string" && safeHref(s.props.href) ? (
        <a className="pr-link" href={s.props.href}>
          {field("label")}
        </a>
      ) : (
        <span>{field("label")}</span>
      );
    case "divider":
      return <hr />;
    case "spacer":
      return (
        <div
          aria-hidden="true"
          style={{ height: number(s.props.height, 0, 600, 40) }}
        />
      );
    case "icon":
      return (
        <p className="pr-icon">
          <span aria-hidden="true">{String(s.props.icon ?? "✦")}</span>
          {field("label")}
        </p>
      );
    case "image-box":
      return (
        <article className="pr-image-box">
          {image()}
          <h2>{field("title")}</h2>
          <p>{field("body")}</p>
        </article>
      );
    case "icon-box":
      return (
        <article>
          <span className="pr-widget-symbol" aria-hidden="true">
            {String(s.props.icon ?? "✦")}
          </span>
          <h2>{field("title")}</h2>
          <p>{field("body")}</p>
        </article>
      );
    case "icon-list":
      return (
        <>
          <h2>{field("title")}</h2>
          <ul className="pr-icon-list">
            {["1", "2", "3"].map((n) => (
              <li key={n}>
                <span aria-hidden="true">✓ </span>
                {field("item" + n)}
              </li>
            ))}
          </ul>
        </>
      );
    case "counter":
      return (
        <div className="pr-counter">
          <strong>
            {number(s.props.value, -1e12, 1e12, 0)}
            {field("suffix")}
          </strong>
          <p>{field("label")}</p>
        </div>
      );
    case "progress": {
      const value = number(s.props.value, 0, 100, 0);
      return (
        <div>
          <label htmlFor={"progress-" + s.id}>
            {field("label")} · {value}%
          </label>
          <progress id={"progress-" + s.id} max={100} value={value}>
            {value}%
          </progress>
        </div>
      );
    }
    case "testimonial":
      return (
        <figure className="pr-testimonial">
          <blockquote>{field("quote")}</blockquote>
          <figcaption>
            <strong>{field("author")}</strong>
            {field("role") ? <p>{field("role")}</p> : null}
          </figcaption>
        </figure>
      );
    case "tabs":
      return (
        <div
          className="pr-widget-tabs"
          role="group"
          aria-label="Məzmun tabları"
        >
          {["1", "2"].map((n, i) => (
            <div className="pr-widget-tab" key={n}>
              <label>
                <input
                  type="radio"
                  name={"tabs-" + s.id}
                  defaultChecked={i === 0}
                />
                {field("tab" + n)}
              </label>
              <div className="pr-widget-tab-content">{field("body" + n)}</div>
            </div>
          ))}
        </div>
      );
    case "accordion":
      return (
        <>
          <h2>{field("title")}</h2>
          {["1", "2"].map((n) => (
            <details key={n}>
              <summary>{field("question" + n)}</summary>
              <p>{field("answer" + n)}</p>
            </details>
          ))}
        </>
      );
    case "social-icons":
      return (
        <nav aria-label="Sosial şəbəkələr" className="pr-social">
          {["1", "2", "3"].map((n) => {
            const href = s.props["href" + n];
            return typeof href === "string" &&
              safeHref(href) &&
              field("label" + n) ? (
              <a key={n} href={href} rel="me noreferrer">
                {field("label" + n)}
              </a>
            ) : null;
          })}
        </nav>
      );
    case "alert":
      return (
        <aside className="pr-widget-alert" role="note">
          <h2>{field("title")}</h2>
          <p>{field("body")}</p>
        </aside>
      );
    case "anchor":
      return (
        <span
          id={
            /^[a-zA-Z][\w-]{0,80}$/.test(String(s.props.anchor))
              ? String(s.props.anchor)
              : "anchor-" + s.id
          }
          aria-label={field("label")}
        />
      );
    case "gallery":
      return (
        <>
          <h2>{field("title")}</h2>
          <div className="pr-gallery">
            {["1", "2", "3"].map((n) => (
              <figure key={n}>{image("src" + n, "alt" + n)}</figure>
            ))}
          </div>
        </>
      );
    default:
      return <p>Dəstəklənməyən modul: {s.type}</p>;
  }
}
