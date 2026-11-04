"use client";
import { useState } from "react";
import Link from "next/link";
import type { Locale } from "../../../../modules/cityline/content";
export interface PostCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  publishedAt?: string;
  categoryIds: string[];
  image?: string;
}
export function PostList({
  posts,
  categories,
  locale,
  title,
}: {
  posts: PostCard[];
  categories: { id: string; title: string }[];
  locale: Locale;
  title?: string | null;
}) {
  const [selected, setSelected] = useState("");
  const visible = selected
    ? posts.filter((p) => p.categoryIds.includes(selected))
    : posts;
  return (
    <section className="news-section" lang="az">
      <div className="section-top">
        <div>
          <p className="eyebrow">CITYLINE-DAN YENİLİKLƏR</p>
          <h2>{title}</h2>
        </div>
      </div>
      {categories.length ? (
        <div className="category-filter" aria-label="Yazı kateqoriyaları">
          <button aria-pressed={!selected} onClick={() => setSelected("")}>
            Bütün yazılar
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              aria-pressed={selected === c.id}
              onClick={() => setSelected(c.id)}
            >
              {c.title}
            </button>
          ))}
        </div>
      ) : null}
      <div className="news-grid">
        {visible.map((p) => (
          <article className="news-card" key={p.id}>
            <Link href={`/${locale}/${p.slug}`}>
              {p.image ? (
                <img
                  src={p.image}
                  alt={p.title}
                  width="720"
                  height="420"
                  loading="lazy"
                />
              ) : null}
              <div className="news-card-content">
                <div className="post-meta">
                  {p.publishedAt ? (
                    <time dateTime={p.publishedAt}>
                      {p.publishedAt
                        .slice(0, 10)
                        .split("-")
                        .reverse()
                        .join(".")}
                    </time>
                  ) : null}
                  {p.categoryIds.map((id) => {
                    const category = categories.find((c) => c.id === id);
                    return category ? (
                      <span key={id}>{category.title}</span>
                    ) : null;
                  })}
                </div>
                <h3>{p.title}</h3>
                <p>{p.summary}</p>
                <span className="text-link">Ətraflı oxu ↗</span>
              </div>
            </Link>
          </article>
        ))}
      </div>
      {visible.length === 0 ? <p>Bu kateqoriyada hələ yazı yoxdur.</p> : null}
    </section>
  );
}
