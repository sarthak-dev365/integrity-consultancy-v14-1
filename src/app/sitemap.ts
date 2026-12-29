import type { MetadataRoute } from 'next';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { publicRecords } from '@/lib/records.mjs';
import { baseURL } from '@/lib/site-seo.mjs';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{if(process.env.IC_DEPLOYMENT==="admin")return [];const s=await getPublishedSite();if(!s.seo.indexing)return [];const paths=['',...Object.keys(s.pages).filter(k=>!['login','register','forgot-password','reset-password'].includes(k))];try{for(const kind of ['job','blog'])for(const row of await publicRecords(kind))paths.push((kind==='job'?'jobs':'blog')+'/'+row.id);}catch{}return paths.map(path=>({url:new URL('/'+path,baseURL()).href}));}
