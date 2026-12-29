import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {publicSettings} from '../src/lib/settings.mjs';
import {waLink} from '../src/lib/security.mjs';
test('V10 supplied business contacts are actionable with no sample mode on fresh install',async()=>{
 const site=validateSite(structuredClone(defaultSite));
 const settings=await publicSettings(site);
 assert.equal(settings.official_phone,'+91 94561 01138');
 assert.equal(settings.official_email,'iitneetconsultancy@gmail.com');
 assert.equal(settings.preview,null);
 assert(waLink(settings.whatsapp_number,site.social.whatsappMessage).startsWith('https://wa.me/919456101138?'));
 assert.equal(site.home.vacancies.showExampleRoles,false);
});
test('V10 compact page defaults preserve editable content, sticky navigation and logo',()=>{
 const site=validateSite(structuredClone(defaultSite));
 assert.equal(site.header.sticky,true);
 assert.equal(site.pages.about.image,'');
 assert.equal(site.pages.about.title,'About Integrity Consultancy');
 assert.equal(site.brand.logo,'/branding/ic-shield-modern.webp');
 assert.equal(site.theme.allowThemeSwitch,true);
 assert(site.home.sections.every(s=>s.animation==='none'));
 assert(site.header.menus.some(m=>m.links.some(l=>l.href==='/login')));
});
