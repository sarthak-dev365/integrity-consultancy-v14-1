import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {parseEnv} from 'node:util';
import {checksum} from '../src/lib/security.mjs';
import {queueDeadline,enqueue,presentQueueTicket,assertUploadScanner} from '../src/lib/scan-queue.mjs';
import {processClaimedTicket,validateQueuedTicket,commitQueuedRecord} from '../src/lib/queued-scan-worker.mjs';
import {signedCleanB2Get,signObject} from '../src/lib/object-storage.mjs';
import {buildNetlifyEnv,serializeEnv} from '../scripts/prepare-netlify-env.mjs';
const now=new Date('2026-12-28T11:00:00Z');
const id='12345678-1234-1234-1234-123456789abc';
const bytes=Buffer.from('%PDF-1.4\n% synthetic\n%%EOF');
const payload={provider:'b2',profileId:'IC-FAC-TEST',name:'test.pdf',size:bytes.length,type:'application/pdf',consent:true};
const ticket=(changes={})=>({id,actor:'faculty-test',purpose:'faculty',payload:JSON.stringify(payload),expires_at:new Date(+now+3600000).toISOString(),state:'processing-offline',...changes});
const config={B2_BUCKET:'integrity-consultancy-v13-staging',B2_REGION:'us-east-005',B2_ENDPOINT:'https://s3.us-east-005.backblazeb2.com',B2_ACCESS_KEY_ID:'dummy-access',B2_SECRET_ACCESS_KEY:'dummy-secret'};
test('queue deadline is fixed to original preparation; expired tickets fail',()=>{
 const expires=new Date(+now+15*60000).toISOString();
 assert.equal(queueDeadline(expires,now),new Date(+now+20*3600000).toISOString());
 assert.equal(queueDeadline(expires,new Date(+now+5*60000)),queueDeadline(expires,now));
 assert.throws(()=>queueDeadline(expires,new Date(+now+16*60000)),/expired/);
 assert.throws(()=>queueDeadline(new Date(+now+86400000).toISOString(),now),/expired/);
});
test('enqueue is owner-bound, purpose-bound, single-use and never marks a record clean',async()=>{
 const t=ticket({state:'pending',expires_at:new Date(+now+15*60000).toISOString()});
 let state='pending',updates=0;
 const db=async(sql,args)=>{
  if(sql.startsWith('SELECT')){
   assert.match(sql,/actor=\?.*purpose IN.*state='pending'/);
   return state==='pending'&&args[1]===t.actor?[t]:[];
  }
  assert.match(sql,/SET state='queued'/);assert.match(sql,/actor=\?.*state='pending'.*expires_at=\?/);
  if(state!=='pending')return [];
  state='queued';updates++;return [{id:t.id}];
 };
 await assert.rejects(enqueue(id,{id:'other'},['faculty'],async()=>{},db,now),/expired/);
 await assert.rejects(enqueue(id,{id:t.actor},['faculty'],async()=>{throw Error('target changed');},db,now),/target changed/);
 const r=await enqueue(id,{id:t.actor},['faculty'],async(p)=>assert.equal(p.profileId,payload.profileId),db,now);
 assert.equal(r.status,'queued');assert.equal(updates,1);
 await assert.rejects(enqueue(id,{id:t.actor},['faculty'],async()=>{},db,now),/expired/);
 assert.equal(presentQueueTicket({...t,state:'queued'},new Date(+now+20*60000)).state,'expired');
});
test('queued mode explicitly requires cloud B2; no scanner approval is synthesized',()=>{
 const names=['IC_MODE','STORAGE_PROVIDER','MALWARE_SCAN_MODE','MALWARE_SCAN_URL','MALWARE_SCAN_TOKEN'],before=Object.fromEntries(names.map(k=>[k,process.env[k]]));
 try{
  Object.assign(process.env,{IC_MODE:'production',STORAGE_PROVIDER:'b2',MALWARE_SCAN_MODE:'local-queue'});delete process.env.MALWARE_SCAN_URL;delete process.env.MALWARE_SCAN_TOKEN;
  assert.doesNotThrow(assertUploadScanner);
  process.env.STORAGE_PROVIDER='r2';assert.throws(assertUploadScanner,/B2/);
  process.env.STORAGE_PROVIDER='b2';process.env.MALWARE_SCAN_MODE='https';assert.throws(assertUploadScanner,/scanner/);
 }finally{for(const [k,v] of Object.entries(before))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
test('rejects malformed unsafe metadata, wrong size, invalid purpose, and expired tickets',()=>{
 assert.doesNotThrow(()=>validateQueuedTicket(ticket(),now));
 for(const change of [{name:'../test.pdf'},{size:11*1024*1024},{provider:'r2'},{profileId:null}]){
  assert.throws(()=>validateQueuedTicket(ticket({payload:JSON.stringify({...payload,...change})}),now));
 }
 assert.throws(()=>validateQueuedTicket(ticket({expires_at:now.toISOString()}),now));
 assert.throws(()=>validateQueuedTicket(ticket({purpose:'linked',payload:JSON.stringify({...payload,consent:false})}),now));
});
function mockIO({verdict='clean',badRead=false,failCommit=false}={}){
 const events=[];
 const io={
  fetchObject:async(method,key,opts)=>{
   events.push(method+' '+key);
   if(method==='PUT'){assert.deepEqual(opts.body,bytes);return new Response(null,{headers:{'x-amz-version-id':'verified-v1'}});}
   if(key.startsWith('clean/')){assert.equal(opts.version,'verified-v1');return new Response(badRead?Buffer.alloc(bytes.length):bytes);}
   return new Response(bytes);
  },
  readBounded:async(res,max)=>{const b=Buffer.from(await res.arrayBuffer());assert(b.length<=max);return b;},
  scan:async(b)=>{assert.deepEqual(b,bytes);events.push('scan');return verdict;},
  searchableText:async()=>({searchText:'',extraction:'manual-review'}),
  commit:async(_db,_t,_p,meta)=>{events.push('commit');assert.equal(meta.scanStatus,'clean');assert.equal(meta.b2Version,'verified-v1');assert.equal(meta.sha256,checksum(bytes));if(failCommit)throw Error('db unavailable');return {id,old:null};},
  deleteObject:async(key)=>events.push('delete '+key),
 };
 return {io,events};
}
test('worker scans exact bytes, verifies immutable readback, then commits and cleans quarantine',async()=>{
 const {io,events}=mockIO();
 await processClaimedTicket(null,ticket(),{io,clock:()=>now});
 assert.deepEqual(events,['GET incoming/'+id,'scan','PUT clean/'+id,'GET clean/'+id,'commit','delete incoming/'+id]);
});
test('rejected file never reaches clean storage or publication',async()=>{
 const {io,events}=mockIO({verdict:'infected'});
 await assert.rejects(processClaimedTicket(null,ticket(),{io,clock:()=>now}),/approve/);
 assert.deepEqual(events,['GET incoming/'+id,'scan']);
});
test('corrupted readback never commits; ambiguous commit never deletes files blindly',async()=>{
 let m=mockIO({badRead:true});
 await assert.rejects(processClaimedTicket(null,ticket(),{io:m.io,clock:()=>now}),/integrity/);
 assert(!m.events.includes('commit'));
 m=mockIO({failCommit:true});
 await assert.rejects(processClaimedTicket(null,ticket(),{io:m.io,clock:()=>now}),/db unavailable/);
 assert(!m.events.some(e=>e.startsWith('delete')));
});
function transactionalDB(t){
 // Actual isolated SQLite transaction for invariants. Strip only PostgreSQL row
 // locks for the test adapter; Neon advisory/row locking needs staging rehearsal.
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE "user"(id TEXT PRIMARY KEY,role TEXT,"emailVerified" INTEGER);
 CREATE TABLE ic_records(id TEXT PRIMARY KEY,kind TEXT,owner_id TEXT,related_id TEXT,unique_key TEXT UNIQUE,title TEXT,status TEXT,data TEXT,created_at TEXT,updated_at TEXT,deleted_at TEXT);
 CREATE TABLE ic_upload_tickets(id TEXT PRIMARY KEY,actor TEXT,purpose TEXT,payload TEXT,expires_at TEXT,state TEXT);
 CREATE TABLE ic_audit(id TEXT PRIMARY KEY,actor TEXT,action TEXT,target TEXT,created_at TEXT);
 INSERT INTO "user" VALUES('faculty-test','faculty',1);
 INSERT INTO ic_records(id,kind,owner_id,status,data) VALUES('IC-FAC-TEST','profile','faculty-test','active','{}');
 `);
 db.prepare('INSERT INTO ic_upload_tickets VALUES(?,?,?,?,?,?)').run(t.id,t.actor,t.purpose,t.payload,t.expires_at,t.state);
 return {db,client:{async query(sql,args=[]){
  const q=sql.replace(/ FOR UPDATE/g,'');
  if(!args.length&&['BEGIN','COMMIT','ROLLBACK'].includes(q)){db.exec(q);return {rows:[]};}
  const st=db.prepare(q),named=Object.fromEntries(args.map((v,i)=>['$'+(i+1),v]));
  if(/^SELECT|RETURNING/i.test(q)||q.includes(' RETURNING ')){
   const rows=args.length?st.all(named):st.all();return {rows:rows.map(r=>Object.hasOwn(r,'emailVerified')?{...r,emailVerified:!!r.emailVerified}:r)};
  }
  if(args.length)st.run(named);else st.run();
  return {rows:[]};
 }}};
}
const meta={storageId:'clean/'+id,provider:'b2',filename:'test.pdf',size:bytes.length,ext:'pdf',sha256:checksum(bytes),b2Version:'verified-v1',scanStatus:'clean'};
test('transaction atomically replaces existing own resume and completes ticket',async()=>{
 const t=ticket(),{db,client}=transactionalDB(t);
 try{
  db.prepare("INSERT INTO ic_records(id,kind,owner_id,related_id,unique_key,status,data) VALUES('old','resume','faculty-test','IC-FAC-TEST','resume:faculty-test','active',?)").run(JSON.stringify({provider:'b2',storageId:'clean/old'}));
  const result=await commitQueuedRecord(client,t,payload,meta,{now});
  assert.equal(result.id,'old');assert.equal(result.old.storageId,'clean/old');
  assert.equal(JSON.parse(db.prepare("SELECT data FROM ic_records WHERE id='old'").get().data).sha256,meta.sha256);
  assert.equal(db.prepare('SELECT state FROM ic_upload_tickets').get().state,'complete');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM ic_audit').get().n,1);
 }finally{db.close();}
});
test('transaction rolls back on audit failure, preserves previous record and pending state',async()=>{
 const t=ticket(),{db,client}=transactionalDB(t);
 try{
  const prior=JSON.stringify({provider:'b2',storageId:'clean/old'});
  db.prepare("INSERT INTO ic_records(id,kind,owner_id,related_id,unique_key,status,data) VALUES('old','resume','faculty-test','IC-FAC-TEST','resume:faculty-test','active',?)").run(prior);
  db.exec("CREATE TRIGGER no_audit BEFORE INSERT ON ic_audit BEGIN SELECT RAISE(ABORT,'audit unavailable'); END;");
  await assert.rejects(commitQueuedRecord(client,t,payload,meta,{now}),/audit unavailable/);
  assert.equal(db.prepare("SELECT data FROM ic_records WHERE id='old'").get().data,prior);
  assert.equal(db.prepare('SELECT state FROM ic_upload_tickets').get().state,'processing-offline');
 }finally{db.close();}
});
test('revoked role, inactive profile and unverified production account cannot publish',async()=>{
 for(const sql of ["UPDATE \"user\" SET role='employer'","UPDATE ic_records SET status='inactive'","UPDATE \"user\" SET \"emailVerified\"=0"]){
  const t=ticket(),{db,client}=transactionalDB(t);
  try{db.exec(sql);await assert.rejects(commitQueuedRecord(client,t,payload,meta,{now}),/authorized/);assert.equal(db.prepare("SELECT COUNT(*) AS n FROM ic_records WHERE kind='resume'").get().n,0);}finally{db.close();}
 }
});
test('B2 download binds exact clean version, private no-store, and validated type; PUT signs disposition',()=>{
 const u=new URL(signedCleanB2Get('clean/'+id,'v1+opaque',{config,type:'application/pdf'}));
 assert.equal(u.searchParams.get('versionId'),'v1+opaque');assert.equal(u.searchParams.get('response-cache-control'),'private, no-store');assert.equal(u.searchParams.get('response-content-type'),'application/pdf');
 assert.throws(()=>signedCleanB2Get('incoming/'+id,'v1',{config}));
 assert.throws(()=>signedCleanB2Get('clean/'+id,'',{config}));
 const p=new URL(signObject('PUT','clean/'+id,{provider:'b2',config,type:'application/pdf',size:123,disposition:"inline; filename*=UTF-8''test.pdf",cacheControl:'private, no-store'}));
 assert.equal(p.searchParams.get('X-Amz-SignedHeaders'),'cache-control;content-disposition;content-length;content-type;host');
});
const prod={DOMAIN:'integrityconsultancy.in',PUBLIC_HOST:'apex',AUTH_SECRET:'x'.repeat(48),DATABASE_URL:'postgresql://owner:pw@ep-lively-queen-bs261drx-pooler.c-7.ap-southeast-1.aws.neon.tech/integrity_consultancy?sslmode=require',DATABASE_URL_UNPOOLED:'postgresql://owner:pw@ep-lively-queen-bs261drx.c-7.ap-southeast-1.aws.neon.tech/integrity_consultancy?sslmode=require',B2_BUCKET:'integrity-consultancy-v13-production',B2_REGION:'us-east-005',B2_ENDPOINT:'https://s3.us-east-005.backblazeb2.com',B2_ACCESS_KEY_ID:'dummy',B2_SECRET_ACCESS_KEY:'dummy',SMTP_URL:'smtps://resend:dummy@smtp.resend.com:465',EMAIL_FROM:'no-reply@notify.integrityconsultancy.in'};
test('Netlify import separates public/admin, keeps scanner local and matches exact production targets',()=>{
 const result=buildNetlifyEnv(prod);
 assert.equal(result.public.APP_URL,'https://integrityconsultancy.in');assert.equal(result.admin.APP_URL,'https://admin.integrityconsultancy.in');
 assert.equal(result.public.MALWARE_SCAN_MODE,'local-queue');assert.equal(result.public.REQUIRE_EMAIL_VERIFICATION,'true');
 assert(!('MALWARE_SCAN_TOKEN' in result.public));assert(!('MALWARE_SCAN_URL' in result.admin));assert.deepEqual(parseEnv(serializeEnv(result.public)),result.public);
 assert.throws(()=>buildNetlifyEnv({...prod,B2_BUCKET:'integrity-consultancy-v13-staging'}));
 assert.throws(()=>buildNetlifyEnv({...prod,MALWARE_SCAN_TOKEN:'local-secret'}));
 assert.throws(()=>buildNetlifyEnv({...prod,DATABASE_URL:prod.DATABASE_URL.replace('ep-lively-queen-bs261drx','ep-steep-flower-bs5umbok')}));
});
test('demo video promotion uses bounded validated media and pinned readback',async()=>{
 const video=Buffer.alloc(48);video.write('ftyp',4);
 const v=ticket({purpose:'demo-video',payload:JSON.stringify({...payload,name:'demo.mp4',type:'video/mp4',size:video.length})});
 const e=[];
 const io={
  fetchObject:async(method,key,opts)=>{
   e.push(method+' '+key);
   if(method==='PUT'){assert.equal(opts.type,'video/mp4');assert.deepEqual(opts.body,video);return new Response(null,{headers:{'x-amz-version-id':'video-v1'}});}
   return new Response(video);
  },
  readBounded:async(response,max)=>{const b=Buffer.from(await response.arrayBuffer());assert(b.length<=max);return b;},
  scan:async b=>{assert.deepEqual(b,video);e.push('scan');return 'clean';},
  searchableText:async()=>{throw Error('Do not extract video text.');},
  commit:async(_c,_t,_p,meta)=>{assert.equal(meta.type,'video/mp4');assert.equal(meta.sha256,checksum(video));e.push('commit');return {id};},
  deleteObject:async key=>e.push('delete '+key),
 };
 await processClaimedTicket(null,v,{io,clock:()=>now});
 assert.deepEqual(e,['GET incoming/'+id,'scan','PUT clean/'+id,'GET clean/'+id,'commit','delete incoming/'+id]);
});
test('V14 Vercel production import keeps independent roles and strips Netlify-only variables',async()=>{
 const {buildVercelEnv}=await import('../scripts/prepare-vercel-env.mjs');
 const result=buildVercelEnv(prod);
 for(const env of Object.values(result)){
  assert(!('NODE_VERSION' in env));assert(!('AWS_LAMBDA_JS_RUNTIME' in env));
  assert(!('MALWARE_SCAN_URL' in env));assert(!('MALWARE_SCAN_TOKEN' in env));
  assert.equal(env.MALWARE_SCAN_MODE,'local-queue');assert.equal(env.REQUIRE_EMAIL_VERIFICATION,'true');
  assert.deepEqual(parseEnv(serializeEnv(env)),env);
 }
 assert.equal(result.public.IC_DEPLOYMENT,'public');assert.equal(result.admin.IC_DEPLOYMENT,'admin');
 assert.throws(()=>buildVercelEnv({...prod,B2_BUCKET:'integrity-consultancy-v13-staging'}));
});

test('fast faculty mode is explicit, cloud-only and not a global scan bypass',async()=>{
 const {fastResumeEnabled,assertFastConfig}=await import('../src/lib/fast-resume.mjs');
 const env={IC_MODE:'production',STORAGE_PROVIDER:'b2',MALWARE_SCAN_MODE:'local-queue',FACULTY_RESUME_MODE:'fast-unscanned'};
 assert.equal(fastResumeEnabled(env),true);
 assert.equal(fastResumeEnabled({...env,FACULTY_RESUME_MODE:'scanned'}),false);
 for(const bad of [{STORAGE_PROVIDER:'r2'},{IC_MODE:'local'},{MALWARE_SCAN_MODE:'https'},{FACULTY_RESUME_MODE:'unknown'}]){
  assert.equal(fastResumeEnabled({...env,...bad}),false);
  assert.throws(()=>assertFastConfig({...env,...bad}));
 }
 const result=buildNetlifyEnv({...prod,FACULTY_RESUME_MODE:'fast-unscanned'});
 assert.equal(result.public.FACULTY_RESUME_MODE,'fast-unscanned');
 assert.equal(result.admin.MALWARE_SCAN_MODE,'local-queue');
 assert.throws(()=>buildNetlifyEnv({...prod,FACULTY_RESUME_MODE:'skip-all'}));
});
const fastPayload={...payload,verification:'fast-unscanned'};
const fastTicket=(changes={})=>ticket({state:'processing-fast',payload:JSON.stringify(fastPayload),...changes});
test('fast tickets cannot enter ordinary queue or bypass scanning for admin/video',async()=>{
 assert.doesNotThrow(()=>validateQueuedTicket(fastTicket(),now,true));
 assert.throws(()=>validateQueuedTicket(fastTicket({purpose:'archive'}),now,true));
 assert.throws(()=>validateQueuedTicket(fastTicket({purpose:'demo-video'}),now,true));
 assert.throws(()=>validateQueuedTicket(fastTicket({state:'processing-offline'}),now));
 assert.throws(()=>validateQueuedTicket(fastTicket({payload:JSON.stringify({...fastPayload,name:'legacy.doc'})}),now,true));
 assert.throws(()=>validateQueuedTicket(ticket(),now,true));
 assert.equal(presentQueueTicket(fastTicket({state:'complete'}),now).state,'stored-unscanned');
 await assert.rejects(enqueue(id,{id:'faculty-test'},['faculty'],()=>{},async()=>[fastTicket({state:'pending'})],now),/Invalid queued upload/);
});
test('fast upload stores exact bytes without scanner or extractor, then atomically commits unscanned status',async()=>{
 const t=fastTicket(),{db,client}=transactionalDB(t),events=[];
 try{
  const io={
   fetchObject:async(method,key,opts)=>{
    events.push(method+' '+key);
    if(method==='PUT'){
      assert.equal(key,'unscanned/'+id);assert.deepEqual(opts.body,bytes);assert.equal(opts.type,'application/octet-stream');assert.match(opts.disposition,/^attachment;/);
      return new Response(null,{headers:{'x-amz-version-id':'fast-v1'}});
    }
    if(key.startsWith('unscanned/'))assert.equal(opts.version,'fast-v1');
    return new Response(bytes);
   },
   readBounded:async(res,max)=>{const b=Buffer.from(await res.arrayBuffer());assert(b.length<=max);return b;},
   scan:async()=>{throw Error('Fast mode must not scan');},searchableText:async()=>{throw Error('Fast mode must not extract');},
   commit:commitQueuedRecord,deleteObject:async key=>events.push('delete '+key),
  };
  const result=await processClaimedTicket(client,t,{io,clock:()=>now,fast:true});
  assert.equal(result.id,id);
  const saved=JSON.parse(db.prepare("SELECT data FROM ic_records WHERE kind='resume'").get().data);
  assert.equal(saved.scanStatus,'not-scanned');assert.equal(saved.storageId,'unscanned/'+id);assert.equal(saved.sha256,checksum(bytes));assert.equal(saved.searchText,'');
  assert.equal(db.prepare('SELECT state FROM ic_upload_tickets').get().state,'complete');
  assert.equal(db.prepare('SELECT action FROM ic_audit').get().action,'upload:not-scanned:resume');
  assert.deepEqual(events,['GET incoming/'+id,'PUT unscanned/'+id,'GET unscanned/'+id,'delete incoming/'+id]);
  await assert.rejects(processClaimedTicket(client,t,{io,clock:()=>now,fast:false}));
 }finally{db.close();}
});
test('fast transaction rejects unauthorized profile or fake clearance; exact download uses unscanned key only',async()=>{
 const t=fastTicket(),{db,client}=transactionalDB(t);
 const fastMeta={...meta,storageId:'unscanned/'+id,scanStatus:'not-scanned'};
 try{
  await assert.rejects(commitQueuedRecord(client,t,fastPayload,meta,{now,fast:true}),/mode mismatch/);
  db.exec("UPDATE ic_records SET status='inactive'");
  await assert.rejects(commitQueuedRecord(client,t,fastPayload,fastMeta,{now,fast:true}),/authorized/);
 }finally{db.close();}
 const {signedUnscannedB2Get}=await import('../src/lib/object-storage.mjs');
 const url=new URL(signedUnscannedB2Get('unscanned/'+id,'fast-v1',{config}));
 assert.equal(url.searchParams.get('versionId'),'fast-v1');
 assert.equal(url.searchParams.get('response-content-type'),'application/octet-stream');
 assert.throws(()=>signedUnscannedB2Get('incoming/'+id,'fast-v1',{config}));
 assert.throws(()=>signedCleanB2Get('unscanned/'+id,'fast-v1',{config}));
});

test('older queued ticket cannot overwrite a newer fast resume',async()=>{
 const t=ticket(),{db,client}=transactionalDB(t);
 try{
  const prior=JSON.stringify({...meta,storageId:'unscanned/'+id,scanStatus:'not-scanned'});
  db.prepare("INSERT INTO ic_records(id,kind,owner_id,related_id,unique_key,status,data,updated_at) VALUES('newer','resume','faculty-test','IC-FAC-TEST','resume:faculty-test','active',?,?)").run(prior,now.toISOString());
  await assert.rejects(commitQueuedRecord(client,t,payload,meta,{now}),/newer resume/);
  assert.equal(db.prepare("SELECT data FROM ic_records WHERE id='newer'").get().data,prior);
 }finally{db.close();}
});
