import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {fields,modules,getStatuses,joiningOptions} from '../src/lib/catalog.mjs';
import {validateData} from '../src/lib/records.mjs';
import {jobJoining} from '../src/lib/job-presentation.mjs';
test('V9 client supplied milestone and consultation and demo links are configurable',()=>{
 const site=structuredClone(defaultSite);
 assert.equal(site.footer.establishedYear,'2010');assert.equal(site.footer.achievementValue,'15K+');assert.equal(site.footer.achievementLabel,'Job opportunities');
 assert(site.pages.consultation);assert(site.pages['demo-lectures']);
 assert(site.home.sections.some(s=>s.key==='demo'));assert(site.home.sections.some(s=>s.key==='consultation'));
 assert.deepEqual(validateSite(site),site);site.footer.establishedYear='bad';assert.throws(()=>validateSite(site),/year/);
});
test('joining windows are shared by profiles, hiring requirements and jobs',()=>{
 for(const value of ['Immediately','Within one week','Within ten days']){assert(joiningOptions.includes(value));for(const kind of ['job','hiring'])assert(fields[kind].find(x=>x.name==='joiningWindow').options.includes(value));assert(fields.profile.find(x=>x.name==='availability').options.includes(value));}
 assert.equal(jobJoining({joiningWindow:'Within ten days',joining:'2027-01-10'}),'Within ten days · 2027-01-10');
 assert.equal(jobJoining({joining:'2027-01-10'}),'2027-01-10');
});
test('consultation intake validates contact, topic and preferred datetime',()=>{
 const input={name:'QA User',email:'qa@example.invalid',mobile:'9876543210',purpose:'Career guidance',preferredDate:'2027-01-10',preferredTime:'10:30'};
 assert.equal(validateData('consultation',input).preferredTime,'10:30');
 for(const bad of [{mobile:'1234'},{preferredDate:'2027-02-30'},{preferredTime:'29:30'},{purpose:'invalid'}])assert.throws(()=>validateData('consultation',{...input,...bad}));
 assert.deepEqual(getStatuses('consultation'),['new','contacted','scheduled','completed','cancelled']);
 assert(modules.find(m=>m.slug==='consultations'));
});
