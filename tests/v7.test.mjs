import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {validateVideo,MAX_VIDEO} from '../src/lib/video.mjs';
import {validateData} from '../src/lib/records.mjs';
import {jobLocation,jobCompensation,jobBenefits} from '../src/lib/job-presentation.mjs';
test('updated CMS controls validate navigation, live ticker and content',()=>{
 const s=structuredClone(defaultSite);assert(s.header.menus.length===2);assert(s.home.sections.some(x=>x.key==='live'));assert(s.home.sections.some(x=>x.key==='outcomes'));assert(s.pages['career-services']);assert.deepEqual(validateSite(s),s);
 s.header.menus[0].links[0].href='/admin';assert.throws(()=>validateSite(s),/public link/);
 const t=structuredClone(defaultSite);t.home.live.intervalSeconds=1;assert.throws(()=>validateSite(t),/interval/);
});
test('alternative mobile uses same India validation',()=>{
 const p={name:'QA Faculty',mobile:'9876543210',alternateMobile:'9123456789',category:'NEET',subjects:['Physics'],qualification:'MSc'};
 assert.equal(validateData('profile',p).alternateMobile,'9123456789');assert.throws(()=>validateData('profile',{...p,alternateMobile:'1234'}),/mobile/);
});
test('live hiring text includes explicit benefits and compensation timing',()=>{
 const d={city:'Kota',state:'Rajasthan',salary:'₹60,000–80,000',salaryPeriod:'Monthly',food:'Not provided',accommodation:'Provided'};
 assert.equal(jobLocation(d),'Kota, Rajasthan');assert.equal(jobCompensation(d),'₹60,000–80,000 / Monthly');assert.equal(jobBenefits(d),'Accommodation: Provided · Food: Not provided');assert.match(jobBenefits({}),/Not specified/);
});
test('demo lecture accepts expected MP4/WebM signatures and rejects mismatches',()=>{
 const mp4=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(12)]);assert.equal(validateVideo('lesson.mp4',mp4,'video/mp4').ext,'mp4');
 const webm=Buffer.concat([Buffer.from('1a45dfa3','hex'),Buffer.alloc(20)]);assert.equal(validateVideo('lesson.webm',webm,'video/webm').ext,'webm');
 assert.throws(()=>validateVideo('lesson.mp4',webm,'video/mp4'));assert.throws(()=>validateVideo('video.html',mp4,'text/html'));assert.equal(MAX_VIDEO,50*1024*1024);
});
