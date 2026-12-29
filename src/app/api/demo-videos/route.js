import {currentUser} from '@/lib/auth.mjs';
import {isLocal,query} from '@/lib/db.mjs';
import {assertOrigin,clean} from '@/lib/security.mjs';
import {profileFor,listRecords,createRecord,getRecord,softDelete,rateLimit,audit} from '@/lib/records.mjs';
import {queueMode,assertUploadScanner,checkQueueCapacity,enqueue,listQueue} from '@/lib/scan-queue.mjs';
import {MAX_VIDEO,storeVideo,deleteVideo} from '@/lib/video.mjs';
import {signObject,fetchObject,deleteObject,isObjectProvider,validateObjectConfiguration,readBounded} from '@/lib/object-storage.mjs';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export const maxDuration=60;
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
async function commit(u,p,name,bytes,type,title){
 if((await listRecords({kind:'demo-video',owner:u.id,limit:1})).total>=3)throw Error('Maximum three active demo lectures.');
 const meta=await storeVideo(name,bytes,type);
 try{return await createRecord('demo-video',{owner:u.id,related:p.id,data:meta,title:clean(title,150)||meta.filename,status:'active'},u.id);}
 catch(e){await deleteVideo(meta).catch(()=>{});throw e;}
}
export async function POST(req){
 let staged=null;
 try{
  assertOrigin(req);const u=await currentUser(req.headers);if(!u||!['faculty','admin'].includes(u.role))return reply({error:'Sign in required.'},401);
  const action=new URL(req.url).searchParams.get('action');
  await rateLimit((action==='status'?'v13-video-status:':'demo-v7:')+u.id,action==='status'?12:20);
  if(action==='remove'){
   const {id}=await req.json(),r=await getRecord(clean(id));
   if(r?.kind!=='demo-video'||(u.role!=='admin'&&r.owner_id!==u.id))return reply({error:'Not found.'},404);
   await softDelete(r.id,u.id);return reply({ok:true});
  }
  if(action==='status')return reply({rows:await listQueue(u,['demo-video'])});
  if(u.role!=='faculty')return reply({error:'Use your faculty account to upload.'},403);
  const p=await profileFor(u.id);if(!p||['inactive','deletion-requested'].includes(p.status))throw Error('Complete an active faculty profile.');
  if(action==='local'){
   if(!isLocal()||process.env.STORAGE_PROVIDER!=='local-dev')throw Error('Use cloud upload.');
   if(Number(req.headers.get('content-length')||0)>MAX_VIDEO+65536)return reply({error:'Video exceeds 50 MiB.'},413);
   const f=await req.formData(),file=f.get('file');
   if(!(file instanceof File)||file.size>MAX_VIDEO||f.get('consent')!=='true')throw Error('Choose a permitted video and confirm consent.');
   const r=await commit(u,p,file.name,Buffer.from(await file.arrayBuffer()),file.type,f.get('title'));return reply({id:r.id});
  }
  const provider=process.env.STORAGE_PROVIDER;
  if(!isObjectProvider(provider))throw Error('Cloud video storage is not configured.');
  validateObjectConfiguration(provider);
  if(action==='prepare')assertUploadScanner();
  const raw=await req.json();
  if(action==='prepare'){
   await checkQueueCapacity(u);
   const name=clean(raw.name,180).replace(/[\\/]/g,'_'),size=Number(raw.size),type=String(raw.type||'application/octet-stream');
   if(raw.consent!==true||!Number.isSafeInteger(size)||size<16||size>MAX_VIDEO||!/\.(mp4|webm)$/i.test(name)||!['video/mp4','video/webm','application/octet-stream'].includes(type))throw Error('Invalid video or missing consent.');
   if((await listRecords({kind:'demo-video',owner:u.id,limit:1})).total>=3)throw Error('Maximum three active demos.');
   const id=randomUUID();await query('INSERT INTO ic_upload_tickets(id,actor,purpose,payload,expires_at,state) VALUES(?,?,?,?,?,?)',[id,u.id,'demo-video',JSON.stringify({provider,name,size,type,title:clean(raw.title,150),profileId:p.id,consent:true}),new Date(Date.now()+15*60000).toISOString(),'pending']);
   return reply({id,url:signObject('PUT','incoming/'+id,{ttl:900,type,size}),type});
  }
  if(action==='complete'){
   const id=clean(raw.id);
   if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid upload ticket.');
   if(queueMode()){
    assertUploadScanner();
    return reply(await enqueue(id,u,['demo-video'],async v=>{if(v.profileId!==p.id||v.consent!==true)throw Error('Upload target changed.');}),202);
   }
   const [t]=await query("UPDATE ic_upload_tickets SET state='processing' WHERE id=? AND actor=? AND purpose='demo-video' AND state='pending' AND expires_at>? RETURNING *",[id,u.id,new Date().toISOString()]);
   if(!t)throw Error('Expired or used ticket.');
   const v=JSON.parse(t.payload);
   if((v.provider||'r2')!==provider){await query("UPDATE ic_upload_tickets SET state='failed' WHERE id=?",[id]);throw Error('Storage changed; start a new upload.');}
   staged='incoming/'+id;const bytes=await readBounded(await fetchObject('GET',staged,{provider}),v.size);
   if(bytes.length!==v.size)throw Error('Upload size differs.');
   const row=await commit(u,p,v.name,bytes,v.type,v.title);
   await query("UPDATE ic_upload_tickets SET state='complete' WHERE id=?",[id]);await deleteObject(staged).catch(()=>audit(u.id,'storage-cleanup-pending',id).catch(()=>{}));staged=null;return reply({id:row.id});
  }
  return reply({error:'Unknown action'},404);
 }catch(e){if(staged){await deleteObject(staged).catch(()=>{});await query("UPDATE ic_upload_tickets SET state='failed' WHERE id=?",[staged.slice(9)]).catch(()=>{});}return reply({error:/database|SQLITE|duplicate/i.test(e.message)?'Database operation failed.':String(e.message).slice(0,180)},e.status||400);}
}
