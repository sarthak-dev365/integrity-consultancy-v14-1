// Search identity only: never use this to configure authentication or storage.
export const PUBLIC_ORIGIN = 'https://www.integrityconsultancy.in';
const publicOrigins = new Set([PUBLIC_ORIGIN, 'https://integrityconsultancy.in']);
export const PUBLIC_PAGES = Object.freeze([
  'jobs', 'about', 'services', 'employer-services', 'career-services', 'consultation',
  'demo-lectures', 'categories', 'subjects', 'locations', 'hire-faculty', 'process',
  'partners', 'success-stories', 'blog', 'whatsapp', 'faq', 'contact',
  'privacy-policy', 'terms-and-conditions',
]);
const authPaths = ['/login', '/register', '/admin-login', '/forgot-password', '/reset-password'];
const privateRoots = ['/admin', '/faculty', '/employer', '/api'];
export function baseURL(env = process.env) {
  try {
    const origin = new URL(env.APP_URL || 'http://localhost:3000').origin;
    return new URL(publicOrigins.has(origin) ? PUBLIC_ORIGIN : origin);
  } catch {
    return new URL('http://localhost:3000');
  }
}
export function productionPublic(env = process.env) {
  try {
    return env.IC_MODE === 'production' && env.IC_DEPLOYMENT === 'public' &&
      publicOrigins.has(new URL(env.APP_URL).origin) &&
      (!env.VERCEL_ENV || env.VERCEL_ENV === 'production') &&
      (!env.VERCEL_TARGET_ENV || env.VERCEL_TARGET_ENV === 'production');
  } catch { return false; }
}
export const indexingAllowed = (site, env = process.env) =>
  productionPublic(env) && site?.seo?.indexing === true;
export function privateSeoPath(path) {
  // Managed CMS images are explicitly public. Resume/video/API endpoints are not.
  if (/^\/api\/site-media\/[a-f0-9-]{36}$/.test(path)) return false;
  return [...authPaths, ...privateRoots].some(root => path === root || path.startsWith(root + '/'));
}
export function robotsPolicy(site, env = process.env) {
  if (!indexingAllowed(site, env)) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: ['/', '/api/site-media/'],
      disallow: privateRoots.flatMap(root => [root + '$', root + '/']) },
    sitemap: new URL('/sitemap.xml', baseURL(env)).href,
  };
}
export const safePublicId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);
