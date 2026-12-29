import { query } from '@/lib/db.mjs';
import { publicMetricPath } from '@/lib/elite.mjs';
import { assertOrigin } from '@/lib/security.mjs';
import { rateLimit } from '@/lib/records.mjs';
export async function POST(req){
 try{assertOrigin(req);if(Number(req.headers.get('content-length')||0)>1024)return new Response(null,{status:413});
 const body=await req.text();if(body.length>1024)return new Response(null,{status:413});
 const path=publicMetricPath(JSON.parse(body).path);if(!path)return new Response(null,{status:400});
 await rateLimit('aggregate-page-views',600);
 await query('INSERT INTO ic_page_metrics(day,path,views) VALUES(?,?,1) ON CONFLICT(day,path) DO UPDATE SET views=ic_page_metrics.views+1',[new Date().toISOString().slice(0,10),path]);
 return new Response(null,{status:204});}catch{return new Response(null,{status:400});}
}
