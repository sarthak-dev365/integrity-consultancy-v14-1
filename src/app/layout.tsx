import type { Metadata,Viewport } from 'next';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { baseURL, indexingAllowed } from '@/lib/site-seo.mjs';
import './globals.css';
export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{
 const s=await getPublishedSite({seo:true});
 return {metadataBase:baseURL(),title:{default:s.seo.title,template:'%s | '+s.brand.name},description:s.seo.description,verification:indexingAllowed(s)&&process.env.GOOGLE_SITE_VERIFICATION?{google:process.env.GOOGLE_SITE_VERIFICATION}:undefined,robots:{index:indexingAllowed(s),follow:indexingAllowed(s)},icons:{icon:'/branding/app-192.png',apple:'/branding/app-192.png'},manifest:s.pwa.enabled?'/manifest.webmanifest':undefined,openGraph:{type:'website',siteName:s.brand.name,title:s.seo.title,description:s.seo.description,images:s.seo.socialImage?[s.seo.socialImage]:[]},twitter:{card:'summary_large_image',title:s.seo.title,description:s.seo.description,images:s.seo.socialImage?[s.seo.socialImage]:[]}};
}
export async function generateViewport():Promise<Viewport>{const s=await getPublishedSite();return {themeColor:s.theme.navy};}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>;}
