import { currentUser } from '@/lib/auth.mjs';
import { assertOrigin } from '@/lib/security.mjs';
import { rateLimit,audit } from '@/lib/records.mjs';
import { studioState,changeStudio } from '@/lib/site-store.mjs';
import { query } from '@/lib/db.mjs';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
const respond=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req){const u=await currentUser(req.headers);if(u?.role!=='admin')return respond({error:'Administrator required'},403);return respond(await studioState());}
export async function POST(req){
 try{
  assertOrigin(req);const u=await currentUser(req.headers);if(u?.role!=='admin')return respond({error:'Administrator required'},403);
  await rateLimit('studio:'+u.id,40);
  if(Number(req.headers.get('content-length')||0)>4*1024*1024)return respond({error:'Request too large'},413);
  if(req.headers.get('content-type')?.startsWith('multipart/form-data')){
   const file=(await req.formData()).get('image');
   if(!(file instanceof File)||file.size<1||file.size>3*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))return respond({error:'Choose JPG, PNG or WebP up to 3 MB.'},400);
   const buffer=await sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:25000000}).rotate().resize({width:1800,height:1400,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();
   const id=randomUUID();
   await query('INSERT INTO ic_site_media(id,name,data,created_at) VALUES(?,?,?,?)',[id,file.name.slice(0,200),buffer.toString('base64'),new Date().toISOString()]);
   await audit(u.id,'site-media-upload',id);
   return respond({id,url:'/api/site-media/'+id,state:await studioState()});
  }
  const raw=await req.text();if(raw.length>500000)return respond({error:'Configuration too large'},413);
  return respond(await changeStudio(JSON.parse(raw),u.id));
 }catch(e){return respond({error:e.status?e.message:'Unable to save. Check your settings and try again.'},e.status||400);}
}
