import type { MetadataRoute } from 'next';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { sitemapEntries } from '@/lib/site-seo.mjs';
import { productionPublic } from '@/lib/seo-policy.mjs';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!productionPublic()) return [];
  return sitemapEntries(await getPublishedSite({ seo: true }));
}
