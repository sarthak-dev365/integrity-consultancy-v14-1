import {query} from './db.mjs';
import {isFastTicket} from './fast-resume.mjs';
import {assertScannerConfigured} from './storage.mjs';

export const QUEUE_MODE='local-queue';
export const queueMode=(env=process.env)=>env.MALWARE_SCAN_MODE===QUEUE_MODE;
export const queuePurposes=['faculty','archive','linked','demo-video'];
export const uuid=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
export function assertUploadScanner(){
  if(queueMode()){
    if(process.env.IC_MODE!=='production'||process.env.STORAGE_PROVIDER!=='b2')
      throw Error('Queued scanning requires a private B2 cloud deployment.');
    return;
  }
  if(process.env.MALWARE_SCAN_MODE&&process.env.MALWARE_SCAN_MODE!=='https')throw Error('Invalid scan mode.');
  assertScannerConfigured();
}
export function queueDeadline(pendingExpiry,now=new Date()){
  const expiry=Date.parse(pendingExpiry);
  if(!Number.isFinite(expiry)||expiry<=+now||expiry>+now+15*60000+1000)throw Error('Upload session expired.');
  // B2 incoming objects are hidden after one day. Deadline stays within 20 hours
  // of original ticket creation, not of a replayed completion request.
  return new Date(expiry-15*60000+20*3600000).toISOString();
}
export async function checkQueueCapacity(u){
  if(!queueMode())return;
  const [row]=await query("SELECT COUNT(*) AS total FROM ic_upload_tickets WHERE actor=? AND (state IN ('pending','queued') AND expires_at>? OR state='processing-offline')",[u.id,new Date().toISOString()]);
  if(Number(row?.total||0)>=(u.role==='admin'?25:3))throw Error('Pending scan queue is full for this account. Wait for clearance.');
  const [global]=await query("SELECT COUNT(*) AS total FROM ic_upload_tickets WHERE (state IN ('pending','queued') AND expires_at>?) OR state='processing-offline'",[new Date().toISOString()]);
  if(Number(global?.total||0)>=100)throw Error('Scan queue is full. Try again after clearance.');
}
export async function enqueue(id,u,purposes,verify,db=query,now=new Date()){
  if(!uuid(id)||!purposes.length||purposes.some(p=>!queuePurposes.includes(p)))throw Error('Invalid upload ticket.');
  const slots=purposes.map(()=>'?').join(',');
  const [ticket]=await db("SELECT * FROM ic_upload_tickets WHERE id=? AND actor=? AND purpose IN ("+slots+") AND state='pending' AND expires_at>?",[id,u.id,...purposes,now.toISOString()]);
  if(!ticket)throw Error('Upload session expired or already used.');
  const p=JSON.parse(ticket.payload);
  if(isFastTicket(p)||p.provider!=='b2'||typeof p.name!=='string'||!Number.isSafeInteger(p.size))throw Error('Invalid queued upload.');
  await verify(p,ticket);
  const deadline=queueDeadline(ticket.expires_at,now);
  const rows=await db("UPDATE ic_upload_tickets SET state='queued',expires_at=? WHERE id=? AND actor=? AND state='pending' AND expires_at=? RETURNING id",[deadline,id,u.id,ticket.expires_at]);
  if(rows.length!==1)throw Error('Upload session expired or already used.');
  return {id,status:'queued',expiresAt:deadline};
}
export function presentQueueTicket(t,now=new Date()){
  let state=t.state;
  if(['queued','pending','processing-offline','processing-fast'].includes(state)&&Date.parse(t.expires_at)<=+now)state='expired';
  try{
    const p=JSON.parse(t.payload);
    if(isFastTicket(p)&&state==='complete')state='stored-unscanned';
    return {id:t.id,name:String(p.name||'Document').slice(0,180),state,expiresAt:t.expires_at};
  }catch{return {id:t.id,name:'Document',state:'failed',expiresAt:t.expires_at};}
}
export async function listQueue(u,purposes){
  if(!purposes.length||purposes.some(p=>!queuePurposes.includes(p)))throw Error('Invalid upload purpose.');
  const rows=await query("SELECT id,payload,state,expires_at FROM ic_upload_tickets WHERE actor=? AND purpose IN ("+purposes.map(()=>'?').join(',')+") AND state IN ('queued','processing-offline','complete','failed','expired','processing-fast') ORDER BY expires_at DESC LIMIT 25",[u.id,...purposes]);
  return rows.map(t=>presentQueueTicket(t));
}
