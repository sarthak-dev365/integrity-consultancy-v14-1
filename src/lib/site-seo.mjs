import { getPublishedSite } from './site-store.mjs';
import { jobOpen, listRecords } from './records.mjs';
import { baseURL, indexingAllowed, PUBLIC_PAGES, safePublicId } from './seo-policy.mjs';
export { baseURL, indexingAllowed } from './seo-policy.mjs';

const trim = value => typeof value === 'string' ? value.trim() : '';
const compact = value => trim(value).replace(/\s+/g, ' ');
export const blogOpen = r => r?.kind === 'blog' && r.status === 'published' && !r.deleted_at;
export const unavailableMetadata = () => ({ title: 'Page not found', robots: { index: false, follow: false } });
export function brandedTitle(title, brand) {
  const t = trim(title), b = trim(brand);
  if (!t) return b;
  return !b || t.toLowerCase().includes(b.toLowerCase()) ? t : t + ' | ' + b;
}
function metadata(site, { title, description, path, image, indexable = true, follow = true, home = false, type = 'website' }, env) {
  const index = indexable && indexingAllowed(site, env);
  const base = baseURL(env), url = new URL(path, base).href;
  const name = site.brand.name;
  const fullTitle = home ? trim(title) || name : brandedTitle(title, name);
  const desc = compact(description);
  const images = [image || site.seo.socialImage].filter(Boolean).map(src => new URL(src, base).href);
  return {
    title: { absolute: fullTitle }, description: desc,
    ...(indexable ? { alternates: { canonical: url } } : {}),
    openGraph: { type, siteName: name, title: fullTitle, description: desc, url, images },
    twitter: { card: 'summary_large_image', title: fullTitle, description: desc, images },
    robots: { index, follow: follow && indexingAllowed(site, env) },
  };
}
export function homeMetadata(site, env = process.env) {
  return metadata(site, { title: site.seo.title, description: site.seo.description, path: '/', home: true }, env);
}
export function staticMetadata(site, key, privatePage = false, env = process.env) {
  const page = site.pages[key];
  if (!page) return unavailableMetadata();
  return metadata(site, {
    title: page.seoTitle || page.title, description: page.seoDescription || page.description,
    path: '/' + key, image: page.image, indexable: !privatePage, follow: !privatePage,
  }, env);
}
export async function pageMetadata(key, privatePage = false) {
  return staticMetadata(await getPublishedSite({ seo: true }), key, privatePage);
}
export function jobListMetadata(site, params = {}, env = process.env) {
  const p = site.pages.jobs;
  const filtered = ['q', 'location', 'category', 'subject', 'type', 'mode', 'experience', 'qualification', 'salary', 'featured', 'urgent']
    .some(key => Array.isArray(params[key]) || trim(params[key])) ||
    (params.sort != null && params.sort !== '' && params.sort !== 'newest');
  // Filtered searches and invalid page numbers are not landing pages.
  const rawPage = params.page;
  const validPage = rawPage == null || rawPage === '' || (typeof rawPage === 'string' && /^[1-9]\d{0,5}$/.test(rawPage));
  const page = validPage ? Number(rawPage || 1) : 1;
  // Only the primary jobs listing is indexed; individual job URLs are in the sitemap.
  return metadata(site, {
    title: p.seoTitle || p.title, description: p.seoDescription || p.description,
    path: '/jobs' + (page > 1 ? '?page=' + page : ''), image: p.image,
    indexable: !filtered && validPage && page === 1, follow: true,
  }, env);
}
export function detailMetadata(site, row, kind, env = process.env) {
  if (!(kind === 'job' ? jobOpen(row) : blogOpen(row)) || !safePublicId(row.id)) return unavailableMetadata();
  const description = compact(row.data.summary || row.data.description || (kind === 'blog' ? row.data.body : '') || row.title).slice(0, 160);
  return metadata(site, {
    title: row.title, description, path: (kind === 'job' ? '/jobs/' : '/blog/') + row.id,
    type: kind === 'blog' ? 'article' : 'website',
  }, env);
}
export function identitySchema(site, env = process.env) {
  const base = baseURL(env), url = base.href;
  const org = { '@type': 'Organization', '@id': url + '#organization',
    name: site.brand.name, url, logo: new URL(site.brand.logo, base).href,
    description: site.seo.description, areaServed: { '@type': 'Country', name: 'India' } };
  const sameAs = ['linkedin', 'facebook', 'instagram', 'youtube', 'x', 'telegram']
    .map(key => site.social?.[key]).filter(value => typeof value === 'string' && value.startsWith('https://'));
  if (sameAs.length) org.sameAs = [...new Set(sameAs)];
  return { '@context': 'https://schema.org', '@graph': [
    org, { '@type': 'WebSite', '@id': url + '#website', name: site.brand.name, url, inLanguage: 'en-IN', publisher: { '@id': org['@id'] } },
  ] };
}
export function breadcrumbs(site, entries, env = process.env) {
  const base = baseURL(env);
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [['Home', '/'], ...entries].map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: new URL(path, base).href,
    })) };
}
export async function sitemapEntries(site, env = process.env, getRecords = listRecords) {
  if (!indexingAllowed(site, env)) return [];
  const base = baseURL(env);
  const entries = [{ url: base.href }, ...PUBLIC_PAGES.filter(key => site.pages[key]).map(key => ({ url: new URL('/' + key, base).href }))];
  const seen = new Set(entries.map(x => x.url));
  // Include only published public records. Limit each query and the sitemap size.
  for (const kind of ['job', 'blog']) {
    for (let page = 1; page <= 250 && entries.length < 50000; page++) {
      const { rows, total } = await getRecords({ kind, status: 'published', publicOnly: kind === 'job', limit: 200, page });
      for (const row of rows) {
        if (entries.length >= 50000) break;
        if (!(kind === 'job' ? jobOpen(row) : blogOpen(row)) || !safePublicId(row.id)) continue;
        const url = new URL((kind === 'job' ? '/jobs/' : '/blog/') + row.id, base).href;
        if (seen.has(url)) continue;
        seen.add(url);
        const date = Date.parse(row.updated_at);
        entries.push({ url, ...(Number.isFinite(date) ? { lastModified: new Date(date) } : {}) });
      }
      if (rows.length < 200 || page * 200 >= total) break;
    }
  }
  return entries;
}
