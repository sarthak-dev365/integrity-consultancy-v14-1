import type { MetadataRoute } from 'next';
import { getPublishedSite } from '@/lib/site-store.mjs';
export const dynamic='force-dynamic';
export default async function manifest():Promise<MetadataRoute.Manifest>{const s=await getPublishedSite();return {id:'/',name:s.pwa.name,short_name:s.pwa.shortName,description:s.pwa.description,start_url:'/',scope:'/',display:s.pwa.enabled?'standalone':'browser',background_color:s.theme.background,theme_color:s.theme.navy,icons:[{src:'/branding/app-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/branding/app-512.png',sizes:'512x512',type:'image/png',purpose:'any'}]};}
