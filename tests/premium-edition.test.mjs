import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {parseSiteConfig} from '../src/lib/site-store.mjs';
import {visibleBanners} from '../src/lib/enterprise.mjs';
import {paletteContrast} from '../src/lib/theme.mjs';
import {assertFeedbackPublication,publicFeedbackRecord} from '../src/lib/public-feedback.mjs';
test('professional default campaigns have local desktop and mobile assets, real links and contrast',()=>{
 const slides=visibleBanners(defaultSite);
 assert.equal(slides.length,4);
 for(const s of slides){assert.ok(existsSync('public'+s.image));assert.ok(existsSync('public'+s.mobileImage));assert.match(s.primary.href,/^\//);}
 for(const p of [defaultSite.theme,defaultSite.theme.dark])assert.ok(paletteContrast(p).every(x=>x.ratio>=4.5));
 assert.equal(defaultSite.home.hero.search,false);
 assert.equal(defaultSite.home.hero.deskSecondary.label,'');
 assert.equal(defaultSite.home.live.publicBrowseLabel,'');
 assert.equal(defaultSite.footer.achievementValue,'15K+');
});
test('new office and professional layout migrate once while later custom edits survive',()=>{
 const old=structuredClone(defaultSite);delete old.professionalVersion;old.officeLocationVersion=1;
 old.business.address='Old office';old.home.hero.search=true;old.footer.achievementValue='15+';
 const next=parseSiteConfig(JSON.stringify(old));assert.match(next.business.address,/39, Street No. 2/);assert.equal(next.footer.achievementValue,'15K+');assert.equal(next.home.hero.search,false);
 next.business.address='Approved future office';next.footer.developerName='New credit';next.home.locations.items.push({title:'Custom district',href:'/jobs?q=custom',image:''});next.home.presentation='complete';
 assert.deepEqual(parseSiteConfig(JSON.stringify(validateSite(next))),next);
});
test('rating and image require consent and remain public-only, no rating invented',()=>{
 const data={person:'Initials',body:'A helpful interview experience.',publicationConsent:true,rating:'4',photo:'/api/site-media/00000000-0000-4000-8000-000000000000',photoConsent:true,privateNotes:'private'};
 const row={id:'x',kind:'testimonial',status:'published',title:'Feedback',data};
 assert.doesNotThrow(()=>assertFeedbackPublication(data,'published'));
 assert.equal(publicFeedbackRecord(row).data.rating,4);
 assert.equal(publicFeedbackRecord(row).data.photo,data.photo);
 assert.equal(publicFeedbackRecord(row).data.privateNotes,undefined);
 assert.throws(()=>assertFeedbackPublication({...data,photoConsent:false},'published'));
 assert.throws(()=>assertFeedbackPublication({...data,photo:'https://example.com/portrait.jpg'},'published'));
 const safe=publicFeedbackRecord({...row,data:{...data,rating:'',photoConsent:false}}).data;
 assert.equal(safe.photo,undefined);assert.equal(safe.rating,undefined);
});
test('curated home includes original live ticker, excludes search, respects section order and has reviews',()=>{
 const home=readFileSync('src/components/home/compact-home.jsx','utf8');
 assert.match(home,/V14Live/);assert.match(home,/CampaignCarousel/);assert.match(home,/home.sections.filter/);assert.doesNotMatch(home,/job-search|advanced-search/);
 const keys=defaultSite.home.sections.map(x=>x.key);assert.ok(keys.indexOf('institutions')<keys.indexOf('community'));assert.ok(keys.indexOf('success')<keys.indexOf('questions'));
});
