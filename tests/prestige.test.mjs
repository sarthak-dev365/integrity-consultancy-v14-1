import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {publicSettings} from '../src/lib/settings.mjs';
test('V5.1 business settings accept real hours, alternate phone and verified maps URL',()=>{
 const s=structuredClone(defaultSite);
 s.business.hours='Monday–Friday, 9 AM–6 PM';
 s.business.alternatePhone='+91 9000000000';
 s.business.mapUrl='https://www.google.com/maps/search/?api=1&query=Example';
 assert.equal(validateSite(s).business.mapUrl,s.business.mapUrl);
 for(const url of ['javascript:alert(1)','https://google.com.evil.invalid/maps','https://www.google.com/login','http://maps.google.com/maps']){
  s.business.mapUrl=url;assert.throws(()=>validateSite(s),/Maps|directions/);
 }
});
test('preview contact info is excluded on hosted mode and does not become an actionable contact',async()=>{
 const oldMode=process.env.IC_MODE,oldUrl=process.env.APP_URL;
 const s=structuredClone(defaultSite);
 s.business.useStudioContacts=true;
 s.business.showContactPreview=true;s.business.phone="";s.business.email="";s.business.whatsappNumber="";
 try{
  process.env.IC_MODE='local';process.env.APP_URL='http://localhost:3000';
  let settings=await publicSettings(s);
  assert.equal(settings.preview.phone,'+91 XXXXX XXXXX');
  assert.equal(settings.official_phone,'');
  assert.equal(settings.whatsapp_number,'');
  assert.equal(settings.official_email,'');
  process.env.IC_MODE='hosted';process.env.APP_URL='https://example.invalid';
  settings=await publicSettings(s);
  assert.equal(settings.preview,null);
  assert.equal(settings.official_phone,'');
 }finally{
  if(oldMode===undefined)delete process.env.IC_MODE;else process.env.IC_MODE=oldMode;
  if(oldUrl===undefined)delete process.env.APP_URL;else process.env.APP_URL=oldUrl;
 }
});
test('success stories and example role settings are preserved in CMS validation',()=>{
 const s=structuredClone(defaultSite);
 assert(s.home.sections.some(x=>x.key==='success'));
 assert(s.home.vacancies.exampleRoles.length===3);
 s.home.vacancies.showExampleRoles=false;
 s.home.success.title='Verified experience';
 assert.deepEqual(validateSite(s),s);
});
