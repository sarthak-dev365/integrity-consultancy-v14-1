import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {todayIndia} from '../src/lib/live-jobs.mjs';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {parseSiteConfig} from '../src/lib/site-store.mjs';
import {controlGuide} from '../src/lib/control-guide.mjs';
import {matchFaculty} from '../src/lib/elite.mjs';
test('V13 uses Indian calendar day consistently for expiry',()=>{
 assert.equal(todayIndia(new Date('2026-12-26T18:29:59Z')),'2026-12-26');
 assert.equal(todayIndia(new Date('2026-12-26T18:30:00Z')),'2026-12-27');
});
test('V13 live settings hydrate older configs and enforce sensible polling interval',()=>{
 const old=structuredClone(defaultSite);delete old.home.live.refreshSeconds;delete old.home.live.publicBrowseLabel;
 old.brand.logo='/branding/logo-display.webp';
 const cfg=parseSiteConfig(JSON.stringify(old));assert.equal(cfg.home.live.refreshSeconds,45);
 assert.equal(cfg.brand.logo,'/branding/ic-shield-modern.webp');
 assert(existsSync('public'+cfg.brand.logo));assert(existsSync('public/branding/logo-display.webp'));
 old.brand.logo='/api/site-media/01234567-89ab-4def-8012-0123456789ab';assert.equal(parseSiteConfig(JSON.stringify(old)).brand.logo,old.brand.logo);
 cfg.home.live.refreshSeconds=1;assert.throws(()=>validateSite(cfg),/10–60/);
});
test('V13 joining window respects one-week and ten-day recruitment deadlines',()=>{
 const j={data:{subject:'Physics',category:'NEET',experience:'3',location:'Kota',joiningWindow:'Within one week'}};
 const p={data:{subjects:['Physics'],category:'NEET',experience:'5',city:'Kota',availability:'Within one week'}};
 assert.equal(matchFaculty(j,p).score,100);
 p.data.availability='Within ten days';assert.equal(matchFaculty(j,p).score,95);
 j.data.joiningWindow='Within ten days';assert.equal(matchFaculty(j,p).score,100);
});
test('V13 control guide contains explicit deep links for hiring, live feed, brand and media',()=>{
 assert(controlGuide.length>=35);
 for(const r of controlGuide)assert(r.route.startsWith('/admin/'));
 for(const path of ['/admin/jobs','/admin/hiring-enquiries','/admin/studio?tab=home&section=live','/admin/studio?tab=media'])assert(controlGuide.some(r=>r.route===path));
});
