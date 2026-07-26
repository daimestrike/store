import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getDb } from "@/lib/db";
import { getCategoryById } from "@/lib/repo";

const BASE = SITE_URL;

export default function sitemap(): MetadataRoute.Sitemap {
  const db = getDb();
  const now = new Date();

  const staticUrls: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, priority: 1, changeFrequency: "daily", lastModified: now },
    { url: `${BASE}/catalog`, priority: 0.9, changeFrequency: "daily", lastModified: now },
    { url: `${BASE}/business`, priority: 0.6, lastModified: now },
    { url: `${BASE}/news`, priority: 0.5, lastModified: now },
    ...(["popular", "new", "promo", "special"] as const).map((k) => ({
      url: `${BASE}/collections/${k}`,
      priority: 0.6,
      lastModified: now,
    })),
    ...db.businessTypes.map((b) => ({ url: `${BASE}/business/${b.slug}`, priority: 0.5, lastModified: now })),
    ...db.content
      .filter((c) => c.published)
      .map((c) => ({
        url: `${BASE}/${c.type === "news" ? "news" : "pages"}/${c.slug}`,
        priority: 0.4,
        lastModified: new Date(c.publishedAt),
      })),
  ];

  const categoryUrls: MetadataRoute.Sitemap = db.categories.map((c) => {
    const parent = c.parentId ? getCategoryById(c.parentId) : null;
    return {
      url: parent ? `${BASE}/catalog/${parent.slug}/${c.slug}` : `${BASE}/catalog/${c.slug}`,
      priority: parent ? 0.7 : 0.8,
      changeFrequency: "weekly" as const,
      lastModified: now,
    };
  });

  const productUrls: MetadataRoute.Sitemap = db.products
    .filter((p) => p.active)
    .map((p) => ({
      url: `${BASE}/product/${p.slug}`,
      priority: 0.6,
      changeFrequency: "weekly" as const,
      lastModified: now,
    }));

  return [...staticUrls, ...categoryUrls, ...productUrls];
}
