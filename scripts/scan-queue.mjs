// Intentionally local, outbound-only. No network listener, no cloud scanner credentials.
import {getPool} from '../src/lib/db.mjs';
import {scan} from '../src/lib/storage.mjs';
import {deleteObject,validateObjectConfiguration} from '../src/lib/object-storage.mjs';
import {processClaimedTicket} from '../src/lib/queued-scan-worker.mjs';
import {uuid} from '../src/lib/scan-queue.mjs';

const target=process.argv[2],mode=process.argv[3];
let pool,client,locked=false;
const targets={
 staging:{compute:'ep-steep-flower-bs5umbok',bucket:'integrity-consultancy-v13-staging'},
 production:{compute:'ep-lively-queen-bs261drx',bucket:'integrity-consultancy-v13-production'},
};
function verifiedTarget(){
  if(!Object.hasOwn(targets,target)||!['--check','--run'].includes(mode)||process.argv.length!==4)throw Error('Choose staging or production and --check or --run.');
  const t=targets[target],e=process.env,p=new URL(e.DATABASE_URL),d=new URL(e.DATABASE_URL_UNPOOLED),suffix='.c-7.ap-southeast-1.aws.neon.tech';
  if(p.hostname!==t.compute+'-pooler'+suffix||d.hostname!==t.compute+suffix||p.pathname!=='/integrity_consultancy'||d.pathname!==p.pathname||p.username!==d.username||!p.username||!p.password||!d.password||![p,d].every(u=>['postgres:','postgresql:'].includes(u.protocol)&&(!u.port||u.port==='5432')&&['require','verify-ca','verify-full'].includes(u.searchParams.get('sslmode')))||e.B2_BUCKET!==t.bucket||e.B2_REGION!=='us-east-005'||e.B2_ENDPOINT!=='https://s3.us-east-005.backblazeb2.com')throw Error('Database or bucket target mismatch.');
  if(e.MALWARE_SCAN_URL!=='https://127.0.0.1:3443/scan'||!e.MALWARE_SCAN_TOKEN||!e.NODE_EXTRA_CA_CERTS||e.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error('Local trusted HTTPS scanner is required.');
  // Direct connection, not transaction pooler, is mandatory for the advisory session lock.
  Object.assign(e,{IC_MODE:'production',STORAGE_PROVIDER:'b2',DATABASE_URL:e.DATABASE_URL_UNPOOLED,RESUME_EXTRACT_URL:'',RESUME_EXTRACT_TOKEN:'',REQUIRE_EMAIL_VERIFICATION:target==='production'?'true':'false'});
  validateObjectConfiguration('b2');
}
const probe=async()=>{if(await scan(Buffer.from('Integrity V13 scanner health check - harmless synthetic text'))!=='clean')throw Error('Scanner unavailable.');};
async function safeCleanup(id,includeClean=false){
  if(!uuid(id))return;
  for(const key of ['incoming/'+id,...(includeClean?['clean/'+id]:[])]){
    try{await deleteObject(key,{provider:'b2'});}catch{console.warn('Object cleanup requires follow-up for ticket '+id+'.');}
  }
}
try{
  verifiedTarget();
  await probe();
  console.log('Local authenticated scanner: PASS');
  pool=getPool();client=await pool.connect();
  const db=await client.query('SELECT current_database() AS db');
  if(db.rows[0]?.db!=='integrity_consultancy')throw Error('Database identity mismatch.');
  console.log('Verified target: '+target+' (private Neon and B2)');
  if(mode==='--check'){
    const counts=await client.query("SELECT state,COUNT(*)::int AS total FROM ic_upload_tickets WHERE state IN ('queued','processing-offline') GROUP BY state ORDER BY state");
    console.table(counts.rows);
    console.log('QUEUE CHECK: PASSED (read-only database check; scanner probe)');
  }else{
    locked=(await client.query('SELECT pg_try_advisory_lock(20261228,13001) AS locked')).rows[0]?.locked===true;
    if(!locked)throw Error('Another scan worker is running. No work claimed.');
    // After a previous process interruption no transaction can have committed a record
    // without also changing its ticket to complete. Mark interrupted claims failed.
    const stale=await client.query("UPDATE ic_upload_tickets SET state='failed' WHERE state='processing-offline' RETURNING id");
    for(const t of stale.rows)await safeCleanup(t.id,true);
    const expired=await client.query("UPDATE ic_upload_tickets SET state='expired' WHERE state='queued' AND expires_at<=$1 RETURNING id",[new Date().toISOString()]);
    for(const t of expired.rows)await safeCleanup(t.id);
    let complete=0,failed=0,cleanup=0;
    for(let i=0;i<25;i++){
      await probe(); // stop before another claim if the local engine goes offline
      const claimed=await client.query("UPDATE ic_upload_tickets SET state='processing-offline' WHERE id=(SELECT id FROM ic_upload_tickets WHERE state='queued' AND expires_at>$1 ORDER BY expires_at,id LIMIT 1 FOR UPDATE SKIP LOCKED) AND state='queued' RETURNING *",[new Date().toISOString()]);
      const t=claimed.rows[0];
      if(!t)break;
      try{
        const result=await processClaimedTicket(client,t,{requireVerified:target==='production'});
        cleanup+=result.cleanup.length;
        complete++;
        console.log('Cleared ticket '+t.id+(result.cleanup.length?' (storage cleanup review needed)':''));
      }catch{
        // If COMMIT was ambiguous, the authoritative state determines cleanup.
        const mark=await client.query("UPDATE ic_upload_tickets SET state='failed' WHERE id=$1 AND state='processing-offline' RETURNING id",[t.id]);
        if(mark.rows.length===1){
          await safeCleanup(t.id,true);failed++;
          console.log('Ticket not cleared; re-upload required: '+t.id);
        }else{
          const state=(await client.query('SELECT state FROM ic_upload_tickets WHERE id=$1',[t.id])).rows[0]?.state;
          if(state!=='complete')throw Error('Unexpected ticket state. Stopped for review.');
          complete++;console.log('Completion confirmed in database: '+t.id);
        }
      }
    }
    console.log('Scan batch finished. Cleared:',complete,'not cleared:',failed,'cleanup review:',cleanup);
    if(failed||cleanup)process.exitCode=1;
  }
}catch{
  console.error('Queue worker stopped safely. Check intended target, local scanner, connectivity and queue state. No secrets printed.');
  process.exitCode=1;
}finally{
  if(client){if(locked)await client.query('SELECT pg_advisory_unlock(20261228,13001)').catch(()=>{});client.release();}
  if(pool)await pool.end().catch(()=>{});
}
