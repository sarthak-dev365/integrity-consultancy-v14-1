import {randomUUID} from 'node:crypto';
import {queuePurposes,uuid} from './scan-queue.mjs';
import {isFastTicket,isFastFormat} from './fast-resume.mjs';
import {validateResume,checksum,clean} from './security.mjs';
import {validateVideo,MAX_VIDEO} from './video.mjs';
import {scan} from './storage.mjs';
import {searchableText} from './document-text.mjs';
import {fetchObject,readBounded,deleteObject,validB2Version} from './object-storage.mjs';

const MiB=1024*1024;
const inactive=p=>!p||['inactive','deletion-requested'].includes(p.status);
const row=(r)=>r.rows[0];
const safeName=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=180&&!/[\x00-\x1f\x7f/\\]/.test(s);
export function validateQueuedTicket(t,now=new Date(),fast=false){
  if(!uuid(t.id)||!queuePurposes.includes(t.purpose)||t.state!==(fast?'processing-fast':'processing-offline')||typeof t.actor!=='string'||!t.actor||
      !Number.isFinite(Date.parse(t.expires_at))||Date.parse(t.expires_at)<=+now)throw Error('Expired or invalid ticket.');
  const p=JSON.parse(t.payload);
  if(fast?(!isFastTicket(p)||t.purpose!=='faculty'||!isFastFormat(p.name)):isFastTicket(p))throw Error('Upload verification mode mismatch.');
  const video=t.purpose==='demo-video';
  const max=video?MAX_VIDEO:t.purpose==='faculty'?10*MiB:25*MiB;
  if(p.provider!=='b2'||!safeName(p.name)||!Number.isSafeInteger(p.size)||p.size<1||p.size>max||typeof p.type!=='string')throw Error('Invalid upload metadata.');
  if(t.purpose!=='archive'&&(typeof p.profileId!=='string'||!p.profileId||p.profileId.length>180))throw Error('Invalid target profile.');
  if(t.purpose==='archive'&&p.profileId!==null)throw Error('Invalid archive target.');
  if(t.purpose!=='faculty'&&p.consent!==true)throw Error('Consent missing.');
  return {p,video,max};
}
async function checkedTarget(client,t,p,requireVerified){
  const u=row(await client.query('SELECT id,role,"emailVerified" FROM "user" WHERE id=$1 FOR UPDATE',[t.actor]));
  const wanted=['faculty','demo-video'].includes(t.purpose)?'faculty':'admin';
  if(u?.role!==wanted||(requireVerified&&u.emailVerified!==true))throw Error('Account is no longer authorized.');
  if(t.purpose==='archive')return null;
  const profile=row(await client.query("SELECT id,owner_id,status FROM ic_records WHERE id=$1 AND kind='profile' AND deleted_at IS NULL FOR UPDATE",[p.profileId]));
  if(inactive(profile)||(wanted==='faculty'&&profile.owner_id!==u.id))throw Error('Profile is no longer authorized.');
  return profile;
}
// The same transaction publishes the record, its audit, and the completed ticket.
// A failed/ambiguous commit must never be followed by blind deletion of the clean object.
export async function commitQueuedRecord(client,t,p,meta,{requireVerified=true,now=new Date(),fast=false}={}){
  if(fast?(!isFastTicket(p)||t.purpose!=='faculty'||meta.scanStatus!=='not-scanned'||meta.storageId!=='unscanned/'+t.id):isFastTicket(p)||meta.scanStatus!=='clean')throw Error('Upload verification mode mismatch.');
  const state=fast?'processing-fast':'processing-offline';
  await client.query('BEGIN');
  try{
    const current=row(await client.query("SELECT * FROM ic_upload_tickets WHERE id=$1 AND state=$2 FOR UPDATE",[t.id,state]));
    if(!current||current.actor!==t.actor||current.payload!==t.payload||current.purpose!==t.purpose||current.expires_at!==t.expires_at||Date.parse(current.expires_at)<=+now)throw Error('Upload no longer eligible.');
    const profile=await checkedTarget(client,t,p,requireVerified);
    const stamp=now.toISOString(),kind=t.purpose==='demo-video'?'demo-video':'resume';
    let id=t.id,old=null,unique=null,owner=profile?.owner_id||null,related=profile?.id||null;
    let data=meta,title=meta.filename;
    if(kind==='demo-video'){
      const count=row(await client.query("SELECT COUNT(*) AS total FROM ic_records WHERE kind='demo-video' AND owner_id=$1 AND deleted_at IS NULL",[t.actor]));
      if(Number(count.total)>=3)throw Error('Maximum three active demo lectures.');
      title=clean(p.title,150)||meta.filename;
    }else if(t.purpose==='archive'){
      unique='archive-hash:'+meta.sha256;
      data={...meta,candidate:clean(p.candidate,180),tags:clean(p.tags,500),searchText:clean(p.searchText,12000)||meta.searchText||'',source:'legacy-import',consentAt:stamp};
    }else{
      const previous=row(await client.query("SELECT id,owner_id,data,updated_at FROM ic_records WHERE kind='resume' AND related_id=$1 AND deleted_at IS NULL LIMIT 1 FOR UPDATE",[profile.id]));
      if(previous){
        if(t.purpose!=='faculty'||previous.owner_id!==t.actor)throw Error('Existing resume not overwritten.');
        id=previous.id;old=JSON.parse(previous.data);
        // An earlier queued upload must not overwrite a more recently stored fast resume.
        const preparedAt=Date.parse(t.expires_at)-(fast?15*60000:20*3600000);
        if(old.scanStatus==='not-scanned'&&Date.parse(previous.updated_at)>preparedAt)throw Error('A newer resume was already stored; start a new upload.');
        const changed=await client.query("UPDATE ic_records SET title=$1,data=$2,status='active',updated_at=$3 WHERE id=$4 AND owner_id=$5 AND deleted_at IS NULL RETURNING id",[title,JSON.stringify(data),stamp,id,t.actor]);
        if(changed.rows.length!==1)throw Error('Resume changed.');
      }else unique='resume:'+(profile.owner_id||profile.id);
    }
    if(!old)await client.query("INSERT INTO ic_records(id,kind,owner_id,related_id,unique_key,title,status,data,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,'active',$7,$8,$8)",[id,kind,owner,related,unique,title,JSON.stringify(data),stamp]);
    await client.query("INSERT INTO ic_audit(id,actor,action,target,created_at) VALUES($1,$2,$3,$4,$5)",[randomUUID(),t.actor,fast?'upload:not-scanned:resume':'scan:clean:'+kind,id,stamp]);
    const completed=await client.query("UPDATE ic_upload_tickets SET state='complete' WHERE id=$1 AND state=$2 RETURNING id",[t.id,state]);
    if(completed.rows.length!==1)throw Error('Ticket changed.');
    await client.query('COMMIT');
    return {id,old};
  }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}
}
const realIO={fetchObject,readBounded,deleteObject,scan,searchableText,commit:commitQueuedRecord};
export async function processClaimedTicket(client,t,{io=realIO,requireVerified=true,clock=()=>new Date(),fast=false}={}){
  const {p,video,max}=validateQueuedTicket(t,clock(),fast);
  const source='incoming/'+t.id,destination=(fast?'unscanned/':'clean/')+t.id;
  // Fetch a bounded snapshot. The same bytes are validated, scanned and copied.
  const bytes=await io.readBounded(await io.fetchObject('GET',source,{provider:'b2'}),p.size);
  if(bytes.length!==p.size)throw Error('Upload size differs.');
  const format=video?validateVideo(p.name,bytes,p.type):{ext:validateResume(p.name,bytes,p.type,max)};
  if(!fast&&await io.scan(bytes)!=='clean')throw Error('Scanner did not approve the file.');
  const type=fast?'application/octet-stream':video?format.type:format.ext==='pdf'?'application/pdf':'application/octet-stream';
  const extra=fast?{searchText:'',extraction:'manual-review'}:video?{}:await io.searchableText(bytes,format.ext);
  const sha256=checksum(bytes);
  const disposition=video?undefined:(fast?"attachment; filename*=UTF-8''":"inline; filename*=UTF-8''")+encodeURIComponent(p.name).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  const put=await io.fetchObject('PUT',destination,{provider:'b2',body:bytes,type,size:bytes.length,disposition,cacheControl:'private, no-store'});
  const version=put.headers.get('x-amz-version-id');
  if(!validB2Version(version))throw Error('Missing immutable storage version.');
  const readback=await io.readBounded(await io.fetchObject('GET',destination,{provider:'b2',version}),bytes.length);
  if(readback.length!==bytes.length||checksum(readback)!==sha256)throw Error('Stored object integrity mismatch.');
  const meta={storageId:destination,provider:'b2',filename:p.name,size:bytes.length,ext:format.ext,type,sha256,scanStatus:fast?'not-scanned':'clean',b2Version:version,...extra};
  const result=await io.commit(client,t,p,meta,{requireVerified,now:clock(),fast});
  // Cleanup only after commit confirmed. B2 lifecycle catches abandoned incoming versions.
  const cleanup=[];
  for(const key of [source,...(result.old?.provider==='b2'&&result.old.storageId!==destination?[result.old.storageId]:[])]){
    try{await io.deleteObject(key,{provider:'b2'});}catch{cleanup.push(key);}
  }
  return {id:result.id,cleanup};
}
