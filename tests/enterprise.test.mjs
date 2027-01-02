import test from 'node:test';import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {visibleBanners} from '../src/lib/enterprise.mjs';
test('campaign scheduling and default fallback',()=>{const site=structuredClone(defaultSite);site.banners.includeMain=false;site.banners.slides[0].startDate='2030-01-01';site.banners.slides[0].endDate='2030-02-01';site.banners.slides.slice(1).forEach(b=>b.enabled=false);assert.equal(visibleBanners(site,'2026-12-19')[0].title,site.home.hero.title);assert.equal(visibleBanners(site,'2030-01-15')[0].title,site.banners.slides[0].title);assert.equal(visibleBanners(site,'2030-03-01')[0].title,site.home.hero.title);});
test('banner validation, link and duration guards',()=>{const site=structuredClone(defaultSite);site.banners.intervalSeconds=0;assert.throws(()=>validateSite(site),/interval/);site.banners.intervalSeconds=7;site.banners.slides[0].mobileImage='https://bad.example/x';assert.throws(()=>validateSite(site),/managed image/);site.banners.slides[0].mobileImage='';site.banners.slides[0].startDate='2030-02-01';site.banners.slides[0].endDate='2030-01-01';assert.throws(()=>validateSite(site),/dates/);});
test('social links accept only official HTTPS platforms',()=>{const site=structuredClone(defaultSite);site.social.linkedin='https://www.linkedin.com/company/example';assert.equal(validateSite(site).social.linkedin,site.social.linkedin);site.social.linkedin='https://linkedin.com.evil.example/';assert.throws(()=>validateSite(site),/official/);site.social.linkedin='javascript:alert(1)';assert.throws(()=>validateSite(site));});
test('business contact configuration rejects unapproved URL schemes and malformed numbers',()=>{
  const config=structuredClone(defaultSite);
  config.business.useStudioContacts=true;
  config.business.email='qa@example.invalid';
  config.business.whatsappNumber='+91 9000000000';
  config.business.whatsappGroup='https://chat.whatsapp.com/ExampleToken';
  assert.equal(validateSite(config).business.email,'qa@example.invalid');
  config.business.whatsappGroup='javascript:alert(1)';
  assert.throws(()=>validateSite(config),/WhatsApp/);
  config.business.whatsappGroup='';
  config.business.phone='123';
  assert.throws(()=>validateSite(config),/phone number/);
});
