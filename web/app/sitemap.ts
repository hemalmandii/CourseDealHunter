import type { MetadataRoute } from 'next';
import { getCatalog } from '@/lib/catalog';
import { CATEGORIES } from '@/lib/categories';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const courses = (await getCatalog()) ?? [];

  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    { url: `${SITE_URL}/today`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${SITE_URL}/explore`, lastModified: now, changeFrequency: 'hourly', priority: 0.8 },
  ];

  // Only list topic pages that currently have at least one matching deal (avoid thin pages).
  for (const category of CATEGORIES) {
    if (courses.some(course => category.keywords.test(course.title))) {
      entries.push({
        url: `${SITE_URL}/category/${category.slug}`,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.7,
      });
    }
  }

  for (const course of courses) {
    const seen = course.last_seen_at ? new Date(course.last_seen_at) : now;
    entries.push({
      url: `${SITE_URL}/deal/${course.id}`,
      lastModified: Number.isNaN(seen.getTime()) ? now : seen,
      changeFrequency: 'daily',
      priority: 0.6,
    });
  }

  return entries;
}
