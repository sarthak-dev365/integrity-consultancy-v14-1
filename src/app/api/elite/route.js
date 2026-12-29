import { currentUser,getAuth } from '@/lib/auth.mjs';
import { assertOrigin,clean } from '@/lib/security.mjs';
import { query } from '@/lib/db.mjs';
import { createRecord,getRecord,listRecords,rateLimit,audit,validateData } from '@/lib/records.mjs';
import { getCatalog,fieldsWithCatalog } from '@/lib/catalog-runtime.mjs';
import { importCandidates,rankCandidates } from '@/lib/elite.mjs';
import {storeResume,removeResume} from '@/lib/storage.mjs';
import {randomUUID} from 'node:crypto';
const reply=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req){
 try{assertOrigin(req);const u=await currentUser(req.headers);if(!u)return reply({error:'Sign in required.'},401);
 const op=new URL(req.url).searchParams.get('action');
 if(op==='employer-request'){
  if(u.role!=='employer')return reply({error:'Employer access required.'},403);
  await rateLimit('employer:'+u.id,15);const raw=await req.json();if(raw.consent!==true)throw Error('Consent required.');
  const data=validateData('hiring',{...raw,email:u.email},fieldsWithCatalog(await getCatalog()));
  const r=await createRecord('hiring',{data,owner:u.id,status:'new'},u.id);return reply({id:r.id});
 }
 if(u.role!=='admin')return reply({error:'Administrator access required.'},403);
 await rateLimit('elite:'+u.id,100);
 if(Number(req.headers.get('content-length')||0)>4*1024*1024)return reply({error:'Request too large'},413);
 if(op==='bulk-resume'){
      if(process.env.MALWARE_SCAN_MODE==='local-queue')throw Error('Use the private queued document upload instead.');
  const form=await req.formData(),file=form.get('resume'),id=clean(form.get('id'));const p=await getRecord(id);
  if(p?.kind!=='profile'||p.status==='deletion-requested')throw Error('Valid faculty ID required.');
  if(!(file instanceof File)||file.size>3*1024*1024)throw Error('File must be under 3 MB.');
  if((await listRecords({kind:'resume',related:p.id,limit:1})).rows.length)throw Error('Existing resume not overwritten.');
  const meta=await storeResume(file);
  try{await createRecord('resume',{data:meta,owner:p.owner_id,related:p.id,unique:'resume:'+(p.owner_id||p.id),title:meta.filename,status:'active'},u.id);}catch(e){await removeResume(meta).catch(()=>{});throw e;}
  return reply({id:p.id});
 }
 let raw={};if(op!=='monitor'){const body=await req.text();if(body.length>550000)throw Error('Request too large');raw=JSON.parse(body);}
 if(op==='import-preview'||op==='import-commit'){
  if(op==='import-commit'&&raw.confirm!==true)throw Error('Confirm authorized recruitment use.');
  const rows=await importCandidates(raw.csv,op==='import-commit',u.id);await audit(u.id,op,String(rows.length));return reply({rows});
 }
 if(op==='match'){return reply(await rankCandidates(await getRecord(clean(raw.jobId))));}
 if(op==='monitor'){
  const start=performance.now();let status='ok';try{await query('SELECT 1');}catch{status='unavailable';}
  const checkedAt=new Date().toISOString(),latency=Math.round(performance.now()-start);
  if(status==='ok'){await query('INSERT INTO ic_monitor_samples(id,checked_at,latency_ms,status) VALUES(?,?,?,?)',[randomUUID(),checkedAt,latency,status]);}
  return reply({status,checkedAt,latency,processUptimeSeconds:Math.round(process.uptime())});
 }
 if(op==='employer-create'){
  const name=clean(raw.name,100),email=clean(raw.email,254).toLowerCase(),password=String(raw.password||'');
  if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12||password.length>128)throw Error('Name, valid email and 12–128 character password required.');
  if((await query('SELECT id FROM "user" WHERE LOWER(email)=?',[email])).length)throw Error('Account already exists; no automatic role elevation.');
  const result=await getAuth().api.signUpEmail({body:{name,email,password}});
  await query('UPDATE "user" SET role=? WHERE id=?',['employer',result.user.id]);
  await query('DELETE FROM "session" WHERE "userId"=?',[result.user.id]);
  await audit(u.id,'employer-create',result.user.id);return reply({id:result.user.id});
 }
 return reply({error:'Unknown operation'},404);
 }catch(e){const msg=String(e.message||'Request failed');return reply({error:/SQLITE|duplicate key|database|relation .*does not exist|connection/i.test(msg)?'Request could not be completed. Review duplicate records and configuration.':msg.slice(0,200)},e.status||400);}
}
