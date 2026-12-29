import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite,pageEditorFields} from '../src/lib/site-config.mjs';
test('default site configuration round trips',()=>assert.deepEqual(validateSite(defaultSite),defaultSite));
test('reject unsafe links and untrusted images',()=>{for(const mutate of [s=>s.header.links[0].href='javascript:alert(1)',s=>s.header.links[0].href='/admin/login',s=>s.home.hero.image='https://remote.invalid/image.png',s=>s.theme.accent='red',s=>s.home.sections.pop()]){const s=structuredClone(defaultSite);mutate(s);assert.throws(()=>validateSite(s));}});
test('all configurable page fields exist',()=>{for(const [key,fields] of Object.entries(pageEditorFields))for(const f of fields)assert.ok(Object.hasOwn(defaultSite.pages[key],f),key+': '+f);});
test('reordering, disabling and editing structured content are valid',()=>{const s=structuredClone(defaultSite);s.home.sections.reverse();s.home.sections[0].enabled=false;s.pages.faq.items.push({title:'New question',text:'Answer'});s.theme.accent='#cc8811';assert.deepEqual(validateSite(s),s);});
