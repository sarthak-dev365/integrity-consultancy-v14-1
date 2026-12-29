import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
test('V8 default editorial layout and persistent configurable Help',()=>{
 const s=structuredClone(defaultSite); assert.equal(s.home.hero.layout,'recruitment-desk');
 assert.equal(s.help.enabled,true);assert.equal(s.help.position,'right');assert(s.help.links.some(l=>l.href==='/faq'));
 assert.equal(s.home.outcomes.showStatistics,false);assert.equal(s.theme.allowThemeSwitch,true);assert.equal(s.header.showIndiaClock,true);
 assert.deepEqual(validateSite(s),s);
 s.help.enabled=false;s.help.position='left';s.home.hero.layout='image-banner';assert.deepEqual(validateSite(s),s);
});
test('Help links must not contain unsafe or private destinations',()=>{
 const s=structuredClone(defaultSite);s.help.links[0].href='/admin';assert.throws(()=>validateSite(s),/public link/);
 s.help.links[0].href='javascript:alert(1)';assert.throws(()=>validateSite(s),/public link/);
 s.help.links[0].href='/faq';s.help.position='center';assert.throws(()=>validateSite(s),/Invalid option/);
});
