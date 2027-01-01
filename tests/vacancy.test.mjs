import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {indiaStates,vacancyLocation,vacancySalary,vacancyRounds,vacancyShareText,categoryMatches,subjectsForJob,categoriesForJob,modesForJob,roundsForJob,contactForJob} from '../src/lib/vacancy.mjs';
import {validateData,createRecord,publicJobs} from '../src/lib/records.mjs';
import {initDomain,getPool} from '../src/lib/db.mjs';
import {matchFaculty,jobStructuredData} from '../src/lib/elite.mjs';
const raw={title:'Synthetic faculty vacancy',categories:['JEE Main','NEET'],subjects:['Physics','Chemistry','Robotics'],customSubjects:['Robotics'],customCategories:[],locationMode:'structured',country:'India',state:'Uttarakhand',district:'Dehradun',city:'Rishikesh',salaryMode:'Up to',salaryUnit:'LPA',salaryMax:'25',experience:'6',teachingMode:'Offline',type:'Full-time',selectionRounds:[{kind:'Written test',mode:'Online'},{kind:'Demo lecture',mode:'Offline'}],description:'Synthetic QA only',institution:'Synthetic Academy'};
test('India roster covers all 28 states and 8 UTs; each district has localities',()=>{
 assert.equal(indiaStates.length,36);
 assert.equal(indiaStates.filter(s=>s.type==='State').length,28);
 assert.equal(indiaStates.filter(s=>s.type==='Union Territory').length,8);
 assert.equal(indiaStates.reduce((n,s)=>n+s.districts.length,0),792);
 let count=0;
 for(const s of indiaStates){
  const d=JSON.parse(readFileSync(new URL('../public/location-data/'+s.id+'.json',import.meta.url),'utf8'));
  assert.deepEqual(Object.keys(d).sort(),s.districts.map(x=>x.id).sort());
  for(const list of Object.values(d)){assert.ok(list.length);assert.equal(new Set(list).size,list.length);count+=list.length;}
 }
 assert.ok(count>680000);
 const uk=indiaStates.find(s=>s.id==='UK');assert.equal(uk.districts.length,13);
 const data=JSON.parse(readFileSync(new URL('../public/location-data/UK.json',import.meta.url)));
 const dehradun=data[uk.districts.find(x=>x.name==='Dehradun').id];
 for(const name of ['Dehradun','Rishikesh','Mussoorie','Vikasnagar'])assert.ok(dehradun.includes(name));
 assert.ok(!dehradun.includes('Roorkee'));
 assert.equal(indiaStates.find(x=>x.id==='LA').districts.length,8);
});
test('vacancy validates structured location, custom place, salary and ordered rounds',()=>{
 const d=validateData('job',raw);
 assert.deepEqual(d.subjects,['Physics','Chemistry','Robotics']);assert.deepEqual(d.categories,['JEE Main','NEET']);
 assert.equal(d.location,'Rishikesh, Dehradun, Uttarakhand');assert.equal(d.salary,'Up to 25 LPA');
 assert.equal(d.selectionRounds[1].kind,'Demo lecture');
 assert.throws(()=>vacancyLocation({...raw,state:'Bihar'}),/district/);
 assert.equal(vacancyLocation({...raw,district:'Custom District',city:'Custom City',customDistrict:true}).district,'Custom District');
 assert.equal(vacancyLocation({...raw,locationMode:'remote'}).location,'Remote / Online');
 assert.equal(vacancyLocation({...raw,locationMode:'pan-india'}).location,'Pan India');
 assert.throws(()=>vacancySalary({...raw,salaryMode:'Range',salaryMin:26}),/Maximum/);
 assert.throws(()=>vacancyRounds({selectionRounds:[{kind:'Other',mode:'Online'}]}),/custom/);
 assert.match(vacancyShareText({data:d,title:d.title}),/Online Written test \+ Offline Demo lecture/);
 assert.equal(categoryMatches('JEE Main','JEE Advanced'),false);
 assert.throws(()=>validateData('job',{...raw,customSubjects:[]}),/custom/);
 const legacy=validateData('job',{title:'Legacy',subject:'Physics',category:'NEET',location:'Patna',salary:'10 LPA'});assert.equal(legacy.location,'Patna');
});
const old={title:'Legacy array faculty',category:['JEE Advanced','Olympiad'],subject:['Physics','Custom Robotics'],teachingMode:['Online','Offline / Classroom'],selectionProcess:['Online Written Test','Classroom Demo','Interview'],contactWhatsapp:'9999999999',location:'Kota',type:'Freelance',description:'Synthetic legacy job',institution:'Synthetic Academy'};
test('legacy array vacancies retain custom values, processes, WhatsApp and work modes on edit or clone',()=>{
 assert.deepEqual(subjectsForJob(old),old.subject);
 assert.deepEqual(categoriesForJob(old),old.category);
 assert.deepEqual(modesForJob(old),['Online','Offline']);
 assert.equal(contactForJob(old),'9999999999');
 assert.equal(roundsForJob(old).length,3);
 const updated=validateData('job',old);
 assert.deepEqual(updated.subjects,old.subject);
 assert.deepEqual(updated.customSubjects,['Custom Robotics']);
 assert.deepEqual(updated.workModes,['Online','Offline']);
 assert.equal(updated.applicationWhatsapp,'9999999999');
 assert.equal(updated.type,'Freelance');
 assert.deepEqual(updated.selectionRounds,roundsForJob(old));
 assert.match(vacancyShareText({data:old,title:old.title}),/Online Written test \+ Offline Demo lecture \+ Interview/);
 assert.match(vacancyShareText({data:old,title:old.title}),/9999999999/);
 assert.equal(validateData('job',{...old,applicationWhatsapp:''}).applicationWhatsapp,'');
 assert.throws(()=>validateData('job',{...old,applicationWhatsapp:'invalid'}),/WhatsApp/);
 assert.equal(matchFaculty({data:old},{data:{subjects:['Custom Robotics'],category:'Olympiad',experience:10}}).eligible,true);
 assert.equal(jobStructuredData({kind:'job',status:'published',id:'test',title:old.title,created_at:'2026-12-01T00:00:00Z',data:old},'https://example.test'),null);
 assert.deepEqual(validateData('job',updated).workModes,updated.workModes);
});
test('isolated SQLite saves and searches multi-category/subject jobs without exposing drafts',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ic-vacancy-'));const previous=process.cwd();
 process.env.IC_MODE='local';process.env.APP_URL='http://localhost:3000';process.chdir(dir);
 try{
  await initDomain();
  const d=validateData('job',raw);
  const j=await createRecord('job',{data:d,status:'published',title:d.title},'qa');
  await createRecord('job',{data:d,status:'draft',title:'Private synthetic draft'},'qa');
  for(const options of [{subject:'Chemistry'},{subject:'Robotics'},{category:'NEET'},{category:'JEE Main'},{location:'Dehradun'},{q:'Rishikesh'}]){
   const r=await publicJobs(options);assert.deepEqual(r.rows.map(x=>x.id),[j.id]);
  }
  for(const options of [{subject:'Mathematics'},{category:'JEE Advanced'}])assert.equal((await publicJobs(options)).total,0);
  const legacy=await createRecord('job',{data:old,status:'published',title:old.title},'qa');
  for(const options of [{category:'JEE Advanced'},{subject:'Custom Robotics'},{category:'Olympiad',teachingMode:'Offline'},{teachingMode:'Online'},{category:['Olympiad','Unknown'],subject:['Custom Robotics','Unknown']}])assert.deepEqual((await publicJobs(options)).rows.map(x=>x.id),[legacy.id]);
  assert.deepEqual(new Set((await publicJobs({teachingMode:'Offline'})).rows.map(x=>x.id)),new Set([legacy.id,j.id]));
  assert.equal((await publicJobs({category:'__proto__'})).total,0);
  assert.equal((await publicJobs({subject:'Robot'})).total,0);

 }finally{getPool().close();delete globalThis.__icPool;process.chdir(previous);rmSync(dir,{recursive:true,force:true});}
});
