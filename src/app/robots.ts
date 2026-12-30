import type { MetadataRoute } from 'next';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { productionPublic, robotsPolicy } from '@/lib/seo-policy.mjs';
export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  if (!productionPublic()) return { rules: { userAgent: '*', disallow: '/' } };
  return robotsPolicy(await getPublishedSite({ seo: true }));
}
