import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {vacancyLocation,vacancyShareText} from '../src/lib/vacancy.mjs';
import {validateData,createRecord,updateRecord,listRecords,publicJobs,adminProfileDetails,adminProfileTitles} from '../src/lib/records.mjs';
import {jobStructuredData} from '../src/lib/elite.mjs';
import {initDomain,getPool,query} from '../src/lib/db.mjs';
const raw={title:'Synthetic district-only vacancy',categories:['JEE Main','NEET'],subjects:['Physics','Chemistry'],locationMode:'structured',country:'India',state:'Uttarakhand',district:'Dehradun',city:'',salaryMode:'Negotiable',experience:'4',workModes:['Offline'],type:'Full-time',description:'Synthetic QA only',institution:'Synthetic Academy'};
test('district-only location permits blank optional city even with Other selected',()=>{
 const d=validateData('job',raw);
 assert.equal(d.city,'');assert.equal(d.location,'Dehradun, Uttarakhand');
 assert.equal(vacancyLocation({...raw,customCity:true}).location,d.location);
 assert.equal(vacancyLocation({...raw,customDistrict:true,district:'Custom district'}).location,'Custom district, Uttarakhand');
 assert.equal(vacancyLocation({...raw,country:'Nepal',state:'Bagmati',district:'Kathmandu'}).location,'Kathmandu, Bagmati, Nepal');
 for(const field of ['country','state','district'])assert.throws(()=>vacancyLocation({...raw,[field]:''}),/country, state and district/);
 assert.throws(()=>vacancyLocation({...raw,city:'__custom__'}),/custom names/);
 const schema=jobStructuredData({id:'synthetic',kind:'job',status:'published',title:d.title,created_at:'2026-12-01T00:00:00Z',data:d},'https://example.test');
 assert.equal(schema.jobLocation.address.addressRegion,'Uttarakhand');
 assert.equal(schema.jobLocation.address.addressLocality,undefined);
 assert.match(vacancyShareText({data:d,title:d.title}),/Location: Dehradun, Uttarakhand/);
});
test('district-only published vacancy survives edit, search and admin filters',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ic-master-vacancy-')),previous=process.cwd();process.env.IC_MODE='local';process.env.APP_URL='http://localhost:3000';process.chdir(dir);
 try{
  await initDomain();const data=validateData('job',raw);
  const job=await createRecord('job',{data,title:data.title,status:'published'},'qa');
  await createRecord('job',{data:{...data,workModes:['Online'],teachingMode:'Online'},title:'Synthetic draft',status:'draft'},'qa');
  assert.deepEqual((await publicJobs({location:'Dehradun'})).rows.map(r=>r.id),[job.id]);
  assert.deepEqual((await listRecords({kind:'job',teachingMode:'Offline',employmentType:'Full-time',subject:'Chemistry'})).rows.map(r=>r.id),[job.id]);
  const changed=await updateRecord(job.id,{data:validateData('job',{...data,title:'Edited district-only vacancy'})},'qa');
  assert.equal(changed.data.city,'');assert.equal(changed.data.location,'Dehradun, Uttarakhand');
  assert.equal((await listRecords({kind:'job',withTotal:false,limit:1})).total,1);
 }finally{getPool().close();delete globalThis.__icPool;process.chdir(previous);rmSync(dir,{recursive:true,force:true});}
});
test('admin profile batch preserves 20-note and latest active resume limits; ignores deleted and unrelated records',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ic-master-batch-')),previous=process.cwd();process.env.IC_MODE='local';process.env.APP_URL='http://localhost:3000';process.chdir(dir);
 try{
  await initDomain();
  const a=await createRecord('profile',{id:'profile-a',data:{},title:'Synthetic A',owner:'a'},'qa'),b=await createRecord('profile',{id:'profile-b',data:{},title:'Synthetic B',owner:'b'},'qa');
  for(let i=0;i<23;i++)await createRecord('note',{id:'note-'+String(i).padStart(2,'0'),related:a.id,data:{},title:'Note '+i},'qa');
  await createRecord('note',{related:b.id,data:{},title:'Other note'},'qa');
  for(const [id,related,stamp] of [['resume-older',a.id,'2026-01-01'],['resume-newer',a.id,'2026-02-01'],['resume-deleted',a.id,'2026-03-01'],['resume-b',b.id,'2026-02-01']]){
   await createRecord('resume',{id,related,data:{filename:id+'.pdf',scanStatus:'not-scanned'},title:id},'qa');await query('UPDATE ic_records SET created_at=? WHERE id=?',[stamp,id]);
  }
  await query('UPDATE ic_records SET deleted_at=? WHERE id=?',['2026-04-01','resume-deleted']);
  const details=await adminProfileDetails([a.id]);assert.equal(details.notesById[a.id].length,20);assert.equal(details.notesById[b.id],undefined);assert.equal(details.resumeById[a.id].id,'resume-newer');assert.equal(details.resumeById[a.id].scanStatus,'not-scanned');
  assert.deepEqual(await adminProfileTitles([a.id,'unknown']),{[a.id]:a.title});
  assert.deepEqual(await adminProfileDetails([]),{notesById:{},resumeById:{}});
 }finally{getPool().close();delete globalThis.__icPool;process.chdir(previous);rmSync(dir,{recursive:true,force:true});}
});
