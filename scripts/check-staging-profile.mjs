// Read-only verification of a synthetic faculty test mobile on the pinned staging database.
import {Pool} from '@neondatabase/serverless';
import {createInterface} from 'node:readline/promises';
let pool,client,rl;
try{
  const e=process.env,p=new URL(e.DATABASE_URL),d=new URL(e.DATABASE_URL_UNPOOLED);
  if(p.hostname!=='ep-steep-flower-bs5umbok-pooler.c-7.ap-southeast-1.aws.neon.tech'||d.hostname!=='ep-steep-flower-bs5umbok.c-7.ap-southeast-1.aws.neon.tech'||p.pathname!=='/integrity_consultancy'||d.pathname!==p.pathname||p.username!==d.username||![p,d].every(u=>['postgres:','postgresql:'].includes(u.protocol)&&(!u.port||u.port==='5432')&&u.password&&['require','verify-ca','verify-full'].includes(u.searchParams.get('sslmode')))||e.NODE_TLS_REJECT_UNAUTHORIZED==='0')
    throw Error('target');
  console.log('STAGING database target: VERIFIED (read-only check)');
  rl=createInterface({input:process.stdin,output:process.stdout});
  const confirm=await rl.question('Type STAGING-ONLY to check a synthetic test profile: ');
  if(confirm!=='STAGING-ONLY')throw Error('cancelled');
  const mobile=(await rl.question('Enter the synthetic mobile used in your test profile (10 digits): ')).trim();
  if(!/^[6-9]\d{9}$/.test(mobile))throw Error('invalid');
  rl.close();rl=null;
  pool=new Pool({connectionString:p.href,max:1});
  client=await pool.connect();
  await client.query('BEGIN READ ONLY');
  if((await client.query('SELECT current_database() AS db')).rows[0]?.db!=='integrity_consultancy')throw Error('target');
  const {rows}=await client.query("SELECT COUNT(*) FILTER(WHERE deleted_at IS NULL)::int AS active, COUNT(*) FILTER(WHERE deleted_at IS NOT NULL)::int AS archived FROM ic_records WHERE kind='profile' AND unique_key=$1",['mobile:'+mobile]);
  await client.query('COMMIT');
  console.log('Active profile using this number: '+(rows[0].active?'YES':'NO'));
  console.log('Archived profile using this number: '+(rows[0].archived?'YES':'NO'));
  console.log('STAGING PROFILE CHECK: COMPLETE (no database changes)');
}catch(e){
  if(client)await client.query('ROLLBACK').catch(()=>{});
  console.error(e.message==='cancelled'?'Check cancelled.':e.message==='invalid'?'Enter a valid 10-digit synthetic mobile.':'Check stopped. Confirm staging configuration and connectivity. No credentials printed.');
  process.exitCode=1;
}finally{rl?.close();client?.release();if(pool)await pool.end().catch(()=>{});}
