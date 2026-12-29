// One synthetic archive only; staging DNS/bucket identities are pinned.
// Never creates, modifies or deletes a real applicant record.
import {randomUUID} from 'node:crypto';
import {getPool} from '../src/lib/db.mjs';
import {scan} from '../src/lib/storage.mjs';
import {checksum} from '../src/lib/security.mjs';
import {fetchObject,readBounded,deleteObject,listB2ObjectVersions,signedCleanB2Get,validateObjectConfiguration} from '../src/lib/object-storage.mjs';
import {enqueue} from '../src/lib/scan-queue.mjs';
import {processClaimedTicket} from '../src/lib/queued-scan-worker.mjs';

let pool,client,locked=false,created=false,actor;
const id=randomUUID(),incoming='incoming/'+id,clean='clean/'+id;
const bytes=Buffer.from('%PDF-1.4\n% Integrity V13 queue smoke synthetic '+id+'\n%%EOF');
const sha=checksum(bytes);
function target(){
 const e=process.env,p=new URL(e.DATABASE_URL),d=new URL(e.DATABASE_URL_UNPOOLED);
 if(p.hostname!=='ep-steep-flower-bs5umbok-pooler.c-7.ap-southeast-1.aws.neon.tech'||d.hostname!=='ep-steep-flower-bs5umbok.c-7.ap-southeast-1.aws.neon.tech'||p.pathname!=='/integrity_consultancy'||d.pathname!==p.pathname||p.username!==d.username||![p,d].every(u=>['postgres:','postgresql:'].includes(u.protocol)&&(!u.port||u.port==='5432')&&u.password&&['require','verify-ca','verify-full'].includes(u.searchParams.get('sslmode')))||e.B2_BUCKET!=='integrity-consultancy-v13-staging'||e.B2_ENDPOINT!=='https://s3.us-east-005.backblazeb2.com'||e.B2_REGION!=='us-east-005'||e.MALWARE_SCAN_URL!=='https://127.0.0.1:3443/scan'||!e.MALWARE_SCAN_TOKEN||!e.NODE_EXTRA_CA_CERTS||e.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error('Synthetic test target mismatch.');
 Object.assign(e,{IC_MODE:'production',STORAGE_PROVIDER:'b2',DATABASE_URL:e.DATABASE_URL_UNPOOLED,RESUME_EXTRACT_URL:'',RESUME_EXTRACT_TOKEN:''});
 validateObjectConfiguration('b2');
}
try{
 target();
 if(await scan(Buffer.from('Integrity V13 scanner check'))!=='clean')throw Error('Scanner unavailable.');
 pool=getPool();client=await pool.connect();
 if((await client.query('SELECT current_database() AS db')).rows[0]?.db!=='integrity_consultancy')throw Error('Wrong database.');
 locked=(await client.query('SELECT pg_try_advisory_lock(20261228,13001) AS locked')).rows[0]?.locked===true;
 if(!locked)throw Error('Another worker is running.');
 const admins=(await client.query("SELECT id FROM \"user\" WHERE role='admin' LIMIT 2")).rows;
 if(admins.length!==1)throw Error('Expected exactly one staging admin.');
 actor=admins[0].id;
 for(const key of [incoming,clean])if((await listB2ObjectVersions(key)).versions.length)throw Error('Synthetic key collision.');
 console.log('Isolated staging target and scanner: VERIFIED');
 const p={provider:'b2',profileId:null,name:'integrity-queue-synthetic.pdf',size:bytes.length,type:'application/pdf',consent:true};
 await client.query("INSERT INTO ic_upload_tickets(id,actor,purpose,payload,expires_at,state) VALUES($1,$2,'archive',$3,$4,'pending')",[id,actor,JSON.stringify(p),new Date(Date.now()+15*60000).toISOString()]);
 created=true;
 await fetchObject('PUT',incoming,{provider:'b2',body:bytes,size:bytes.length,type:p.type});
 const queued=await enqueue(id,{id:actor},['archive'],async(meta)=>{if(meta.profileId!==null||meta.consent!==true)throw Error('Unexpected target.');});
 if(queued.status!=='queued'||(await client.query('SELECT id FROM ic_records WHERE id=$1',[id])).rows.length)throw Error('Premature publication.');
 console.log('Private upload and queued (not published) state: PASS');
 const t=(await client.query("UPDATE ic_upload_tickets SET state='processing-offline' WHERE id=$1 AND state='queued' RETURNING *",[id])).rows[0];
 const result=await processClaimedTicket(client,t,{requireVerified:false});
 if(result.id!==id||result.cleanup.length)throw Error('Promotion or cleanup failed.');
 const r=(await client.query("SELECT data FROM ic_records WHERE id=$1 AND kind='resume' AND owner_id IS NULL AND related_id IS NULL",[id])).rows[0],meta=JSON.parse(r?.data||'null');
 if(meta?.storageId!==clean||meta.sha256!==sha||meta.scanStatus!=='clean'||!meta.b2Version)throw Error('Clean object metadata mismatch.');
 if((await client.query('SELECT state FROM ic_upload_tickets WHERE id=$1',[id])).rows[0]?.state!=='complete')throw Error('Ticket did not complete.');
 console.log('Real ClamAV scan, B2 clean version and database publication: PASS');
 const url=signedCleanB2Get(clean,meta.b2Version,{type:'application/pdf'});
 const response=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!response.ok||!response.headers.get('content-type')?.includes('application/pdf')||!bytes.equals(await readBounded(response,bytes.length)))throw Error('Pinned signed download failed.');
 console.log('Version-pinned signed download and checksum: PASS');
 const attachment=await fetch(signedCleanB2Get(clean,meta.b2Version,{type:'application/octet-stream'}),{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(!attachment.ok||!attachment.headers.get('content-type')?.includes('application/octet-stream')||!bytes.equals(await readBounded(attachment,bytes.length)))throw Error('Download content type mismatch.');
 console.log('Download content-type override: PASS');
}catch{
 console.error('Staging smoke test stopped. No credentials or signed URLs printed.');
 process.exitCode=1;
}finally{
 if(client&&created){
  try{
   await client.query('BEGIN');
   const t=(await client.query('SELECT actor,purpose,payload FROM ic_upload_tickets WHERE id=$1 FOR UPDATE',[id])).rows[0];
   const data=JSON.parse(t?.payload||'null');
   if(t?.actor!==actor||t.purpose!=='archive'||data?.name!=='integrity-queue-synthetic.pdf')throw Error('Synthetic ticket changed; manual review.');
   const r=(await client.query('SELECT kind,owner_id,related_id,data FROM ic_records WHERE id=$1 FOR UPDATE',[id])).rows[0];
   if(r){
    const m=JSON.parse(r.data);
    if(r.kind!=='resume'||r.owner_id!==null||r.related_id!==null||m.storageId!==clean||m.sha256!==sha)throw Error('Synthetic record changed; manual review.');
    await client.query('DELETE FROM ic_records WHERE id=$1',[id]);
   }
   await client.query("DELETE FROM ic_audit WHERE actor=$1 AND target=$2 AND action='scan:clean:resume'",[actor,id]);
   await client.query('DELETE FROM ic_upload_tickets WHERE id=$1 AND actor=$2',[id,actor]);
   await client.query('COMMIT');
   for(const key of [incoming,clean]){
    await deleteObject(key);
    const v=await listB2ObjectVersions(key);
    if(v.versions.length||v.truncated)throw Error('Synthetic cleanup incomplete.');
   }
   console.log('Exact synthetic record, ticket and B2 versions removed: PASS');
  }catch{await client.query('ROLLBACK').catch(()=>{});console.error('Cleanup requires review for synthetic ticket '+id+'.');process.exitCode=1;}
 }
 if(client){if(locked)await client.query('SELECT pg_advisory_unlock(20261228,13001)').catch(()=>{});client.release();}
 if(pool)await pool.end().catch(()=>{});
 if(!process.exitCode&&created)console.log('LIVE STAGING QUEUE SMOKE: PASSED (browser and hosted Netlify tests still required)');
}
