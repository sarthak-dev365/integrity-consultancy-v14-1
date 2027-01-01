import {productionPublic,privateSeoPath} from './lib/seo-policy.mjs';
import {NextResponse} from 'next/server';
export function proxy(req){
 const mode=process.env.IC_DEPLOYMENT||'combined',path=req.nextUrl.pathname;
 const adminPath=path==='/admin'||path.startsWith('/admin/')||path==='/admin-login';
 if(mode==='public'&&adminPath)return new NextResponse('Not found',{status:404,headers:{'X-Robots-Tag':'noindex, nofollow','Cache-Control':'no-store'}});
 if(mode==='admin'){
  if(path==='/'){const res=NextResponse.redirect(new URL('/admin',req.url));res.headers.set('X-Robots-Tag','noindex, nofollow');return res;}
  if(!adminPath&&!/^\/location-data\/[A-Z]{2}\.json$/.test(path)&&!path.startsWith('/api/')&&!['/robots.txt','/sitemap.xml','/admin-app.webmanifest','/offline.html','/sw.js'].includes(path)&&!path.startsWith('/branding/')&&!path.startsWith('/images/')&&!path.startsWith('/audio/')&&!path.startsWith('/_next/'))return new NextResponse('Not found',{status:404,headers:{'X-Robots-Tag':'noindex, nofollow'}});
  const res=NextResponse.next();res.headers.set('X-Robots-Tag','noindex, nofollow');return res;
 }
 const res=NextResponse.next();
 if(!productionPublic()||privateSeoPath(path)||path.startsWith('/location-data/'))res.headers.set('X-Robots-Tag','noindex, nofollow');
 return res;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
