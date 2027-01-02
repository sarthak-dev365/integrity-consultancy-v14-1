import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {legacyDefaults} from '../src/lib/v13-defaults.mjs';
import {previousDefaults} from '../src/lib/v14-defaults.mjs';
import {parseSiteConfig} from '../src/lib/site-store.mjs';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function legacy(){const s=structuredClone(defaultSite);for(const [path,value] of Object.entries(legacyDefaults)){const p=path.split('.');p.slice(0,-1).reduce((x,k)=>x[k],s)[p.at(-1)]=structuredClone(value);}return s;}
test('V14.1 enables every CMS section while keeping the approved institution directory',()=>{
 assert.equal(defaultSite.home.sections.length,22);
 assert(defaultSite.home.sections.every(x=>x.enabled));
 assert.equal(defaultSite.home.audiences.cards[0].points.split('\n').length,3);
 assert.equal(defaultSite.home.audiences.cards[1].points.split('\n').length,3);
 assert.deepEqual(defaultSite.home.institutions.items.map(x=>x.title),['Aakash Institute','ALLEN','PW']);
 assert.deepEqual(validateSite(defaultSite),defaultSite);
});
test('exact V13 defaults migrate to the complete homepage and palette',()=>{
 const cfg=parseSiteConfig(JSON.stringify(legacy()));
 assert.deepEqual(cfg.home.sections,defaultSite.home.sections);
 assert.deepEqual(cfg.home.institutions.items,defaultSite.home.institutions.items);
 assert.deepEqual(cfg.theme,defaultSite.theme);
 assert.equal(cfg.home.live.refreshSeconds,45);
});
test('custom institutions, theme and section order are not reset',()=>{
 const s=legacy();s.home.institutions.items.push({title:'Custom institution',image:'',href:'/jobs'});
 s.theme.accent='#a02424';s.home.hero.title='Custom heading';s.home.sections.reverse();
 const cfg=parseSiteConfig(JSON.stringify(s));
 assert.deepEqual(cfg.home.institutions.items,s.home.institutions.items);
 assert.deepEqual(cfg.home.sections,s.home.sections);
 assert.equal(cfg.theme.accent,s.theme.accent);assert.equal(cfg.home.hero.title,'Custom heading');
});
test('native navigation dialog, opaque themed surfaces and one footer WhatsApp',()=>{
 assert.match(read('src/components/layout/navigation.jsx'),/showModal\(/);
 assert.match(read('src/styles/v14/chrome.css'),/\.v14-drawer\{[^}]+background:var\(--v14-surface\)/);
 assert.match(read('src/components/layout/footer.jsx'),/excludeWhatsApp/);
 assert.match(read('src/components/layout/social-links.jsx'),/!excludeWhatsApp/);
});

test('untouched previous V14 settings restore all sections and original content',()=>{
 const s=structuredClone(defaultSite);
 for(const [path,value] of Object.entries(previousDefaults)){const parts=path.split('.');parts.slice(0,-1).reduce((x,k)=>x[k],s)[parts.at(-1)]=structuredClone(value);}
 const cfg=parseSiteConfig(JSON.stringify(s));
 assert.deepEqual(cfg.home.sections,defaultSite.home.sections);
 for(const key of ['hero','audiences','story','consultation','institutions','services','live'])assert.deepEqual(cfg.home[key],defaultSite.home[key]);
 assert.equal(cfg.header.showIndiaClock,true);
 assert.equal(cfg.footer.contactStrip,false);
 s.home.sections[1].enabled=false;s.home.hero.description='Custom published content';
 const custom=parseSiteConfig(JSON.stringify(s));
 assert.deepEqual(custom.home.sections,s.home.sections);assert.equal(custom.home.hero.description,'Custom published content');
});
test('complete layout restores V13 content without inventing records',()=>{
 const experience=read('src/components/home/experience.jsx'),sections=read('src/components/home/v14-sections.jsx');
 for(const key of defaultSite.home.sections.map(s=>s.key))assert.match(experience,new RegExp('\\b'+key+':\\(\\)'));
 for(const key of ['deskTitle','deskDescription','deskPrimary','deskSecondary','publicBrowseLabel','Career guidance team','Request a preferred date and time','establishedYear','achievementValue'])assert(sections.includes(key),key);
 assert.match(experience,/s.key!=='success'\|\|stories.length/);
});
