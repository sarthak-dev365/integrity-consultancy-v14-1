import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {parseSiteConfig} from '../src/lib/site-store.mjs';
import {resolvedMode,themeVariables,paletteContrast} from '../src/lib/theme.mjs';
test('V12 appearance supports independent display modes and accessible default contrasts',()=>{
 const s=structuredClone(defaultSite);
 assert.equal(validateSite(s).theme.allowThemeSwitch,true);
 assert.equal(resolvedMode(s.theme,'dark'),'dark');
 assert.equal(resolvedMode(s.theme,'unknown'),'light');
 for(const p of [s.theme,s.theme.dark])for(const pair of paletteContrast(p))assert(pair.ratio>=4.5,pair.label);
 const vars=themeVariables(s.theme);
 assert.notEqual(vars['--ic12-light-text'],vars['--ic12-dark-text']);
 s.theme.allowThemeSwitch=false;assert.equal(validateSite(s).theme.allowThemeSwitch,false);
 assert.equal(resolvedMode(s.theme,'dark'),'light');
 const nav=readFileSync('src/components/layout/navigation.jsx','utf8');assert(nav.includes('ThemeToggle'));
 for(const page of ['src/app/(public)/layout.jsx','src/app/admin/studio/preview/page.jsx'])assert(readFileSync(page,'utf8').includes('v12-corporate'));
});
test('V12 directory is editable, not a claim of actual partners',()=>{
 const s=validateSite(structuredClone(defaultSite));
 assert.deepEqual(s.home.institutions.items.map(x=>x.title),['Aakash Institute','ALLEN','PW']);
 assert(s.home.institutions.notice.includes('does not imply partnership'));
 for(const item of s.home.institutions.items){assert(item.href.startsWith('/jobs?q='));if(item.image)assert(existsSync('public'+item.image));}
 assert(s.home.sections.some(x=>x.key==='institutions'&&x.enabled));
 assert(existsSync('public'+s.home.vacancies.image));assert(existsSync('public'+s.home.consultation.image));
 s.home.institutions.items[0].image='/api/site-media/01234567-89ab-4def-8012-0123456789ab';
 s.home.institutions.items.push({title:'New Institute',image:'',href:'/jobs'});
 assert.equal(validateSite(s).home.institutions.items.at(-1).title,'New Institute');
});
test('V10 and V11 saved content hydrates the new fields without resetting CMS edits',()=>{
 const old=structuredClone(defaultSite);
 delete old.theme.defaultMode;delete old.theme.dark;
 Object.assign(old.theme,{allowThemeSwitch:false,navy:'#22162c',accent:'#ba2143',blue:'#28166b',background:'#fffcea',text:'#35263f'});
 old.home.hero.title='Custom title';
 old.home.sections=old.home.sections.filter(x=>x.key!=='institutions');
 delete old.home.institutions;delete old.home.vacancies.image;delete old.home.vacancies.imageAlt;
 const s=parseSiteConfig(JSON.stringify(old));
 assert.equal(s.home.hero.title,'Custom title');assert.equal(s.theme.navy,defaultSite.theme.navy);assert.equal(s.theme.allowThemeSwitch,true);
 assert.equal(s.home.vacancies.image,defaultSite.home.vacancies.image);
 assert(s.home.sections.findIndex(x=>x.key==='institutions')<s.home.sections.findIndex(x=>x.key==='community'));
 old.theme.navy='#123456';assert.equal(parseSiteConfig(JSON.stringify(old)).theme.navy,'#123456');
 old.home.institutions={...s.home.institutions,items:['Aakash Institute','ALLEN','Motion','Pulson','ATC'].map(title=>({title,image:'',href:'/jobs?q='+encodeURIComponent(title)}))};
 assert.equal(parseSiteConfig(JSON.stringify(old)).home.institutions.items.length,3);
 old.home.institutions.items[0].title='Custom institute';assert.equal(parseSiteConfig(JSON.stringify(old)).home.institutions.items.length,5);
});
