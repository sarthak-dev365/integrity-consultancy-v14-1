import {currentUser} from '@/lib/auth.mjs';
import {getRecord,audit} from '@/lib/records.mjs';
import {localVideo} from '@/lib/video.mjs';
import {signObject,isObjectProvider,signedCleanB2Get} from '@/lib/object-storage.mjs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(req,{params}){
 try{
  const u=await currentUser(req.headers),{id}=await params,r=await getRecord(id);
  if(!u||r?.kind!=='demo-video'||(u.role!=='admin'&&r.owner_id!==u.id))return new Response('Not found',{status:404,headers});
  await audit(u.id,'view:demo-video',id);
  if(isObjectProvider(r.data.provider)&&r.data.scanStatus==='clean')return new Response(null,{status:302,headers:{...headers,Location:r.data.provider==='b2'&&r.data.b2Version?signedCleanB2Get(r.data.storageId,r.data.b2Version,{type:r.data.type}):signObject('GET',r.data.storageId,{provider:r.data.provider,ttl:120}),'Referrer-Policy':'no-referrer'}});
  const bytes=await localVideo(r.data),h={...headers,'Content-Type':r.data.type,'Accept-Ranges':'bytes','Content-Disposition':'inline'};
  const range=req.headers.get('range');
  if(range){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m)return new Response(null,{status:416,headers:{...h,'Content-Range':'bytes */'+bytes.length}});const start=Number(m[1]),end=Math.min(m[2]?Number(m[2]):bytes.length-1,bytes.length-1);if(start>end||start>=bytes.length)return new Response(null,{status:416,headers:{...h,'Content-Range':'bytes */'+bytes.length}});return new Response(new Uint8Array(bytes.subarray(start,end+1)),{status:206,headers:{...h,'Content-Range':'bytes '+start+'-'+end+'/'+bytes.length,'Content-Length':String(end-start+1)}});}
  return new Response(new Uint8Array(bytes),{headers:{...h,'Content-Length':String(bytes.length)}});
 }catch{return new Response('Video unavailable',{status:503,headers});}
}
