import type { MetadataRoute } from 'next';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { baseURL } from '@/lib/site-seo.mjs';
export const dynamic='force-dynamic';
export default async function robots():Promise<MetadataRoute.Robots>{if(process.env.IC_DEPLOYMENT==="admin")return {rules:{userAgent:"*",disallow:"/"}};const s=await getPublishedSite();return {rules:s.seo.indexing?{userAgent:'*',allow:'/',disallow:['/admin','/employer','/faculty','/api','/login','/register','/admin-login','/forgot-password','/reset-password']}:{userAgent:'*',disallow:'/'},sitemap:new URL('/sitemap.xml',baseURL()).href};}
