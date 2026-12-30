import { upgradeSeoDefaults } from './seo-defaults.mjs';
import { query } from './db.mjs';
import { legacyDefaults } from './v13-defaults.mjs';
import { previousDefaults } from './v14-defaults.mjs';
import { defaultSite,validateSite } from './site-config.mjs';
import { audit } from './records.mjs';
import { randomUUID } from 'node:crypto';
const json=()=>JSON.stringify(defaultSite);
function hydrate(value,template=defaultSite){
 if(Array.isArray(template)){if(!Array.isArray(value))return template;return template.length?value.map(v=>hydrate(v,template.find(t=>t?.key===v?.key)||template[0])):value;}
 if(template&&typeof template==='object')return Object.fromEntries(Object.entries(template).map(([k,v])=>[k,hydrate(value?.[k],v)]));
 return value===undefined?template:value;
}
export const parseSiteConfig=s=>{const old=JSON.parse(s),cfg=hydrate(old);const expected=defaultSite.home.sections;
 if(old.brand?.logo==='/branding/logo-display.webp')cfg.brand.logo=defaultSite.brand.logo;
 if(old.home?.live?.emptyText==='No vacancies are published right now. Explore all active roles or submit your profile.')cfg.home.live.emptyText=defaultSite.home.live.emptyText;
 // Upgrade only untouched V10 palette values; retain custom published colors and content.
 // V11 deliberately disabled switching. Re-enable it when upgrading an older config.
 if(!old.theme?.defaultMode){
  cfg.theme.allowThemeSwitch=true;
  // Upgrade only the untouched V11 directory; preserve custom institution lists.
  const legacy=['Aakash Institute','ALLEN','Motion','Pulson','ATC'].map(title=>({title,image:'',href:'/jobs?q='+encodeURIComponent(title)}));
  if(JSON.stringify(old.home?.institutions?.items)===JSON.stringify(legacy))cfg.home.institutions.items=structuredClone(defaultSite.home.institutions.items);
 }
 // V14.1 restores complete V13 content for untouched V13 or V14.0 defaults.
 // Custom section order, visibility, content, palette and directory stay intact.
 for(const [path,legacy] of Object.entries(legacyDefaults)){
  const parts=path.split('.'),value=parts.reduce((v,k)=>v?.[k],old);
  if(JSON.stringify(value)!==JSON.stringify(legacy)&&JSON.stringify(value)!==JSON.stringify(previousDefaults[path]))continue;
  const parent=parts.slice(0,-1).reduce((v,k)=>v[k],cfg);
  parent[parts.at(-1)]=structuredClone(parts.reduce((v,k)=>v[k],defaultSite));
 }
 const oldColors={navy:'#22162c',accent:'#ba2143',blue:'#28166b',background:'#fffcea',text:'#35263f'};
 if(Object.entries(oldColors).every(([k,v])=>old.theme?.[k]?.toLowerCase()===v))for(const k of Object.keys(oldColors))cfg.theme[k]=defaultSite.theme[k];
 cfg.home.sections=cfg.home.sections.filter(x=>expected.some(e=>e.key===x.key));for(const s of expected)if(!cfg.home.sections.some(x=>x.key===s.key)){const at=s.key==='institutions'?cfg.home.sections.findIndex(x=>x.key==='community'):-1;if(at>=0)cfg.home.sections.splice(at,0,s);else cfg.home.sections.push(s);}
 return validateSite(upgradeSeoDefaults(cfg,old));};
const parse=parseSiteConfig;
export async function getPublishedSite({seo=false}={}){
 try{const [r]=await query("SELECT published FROM ic_site_state WHERE id='site'");return r?parse(r.published):defaultSite;}catch{return seo?{...defaultSite,seo:{...defaultSite.seo,indexing:false}}:defaultSite;}
}
export async function studioState(){
 await query("INSERT INTO ic_site_state(id,draft,published,draft_rev,published_rev,updated_at) VALUES('site',?,?,0,0,?) ON CONFLICT(id) DO NOTHING",[json(),json(),new Date().toISOString()]);
 const [r]=await query("SELECT * FROM ic_site_state WHERE id='site'");
 const history=await query("SELECT id,revision,created_at FROM ic_site_versions ORDER BY revision DESC LIMIT 30");
 const media=await query("SELECT id,name,created_at FROM ic_site_media ORDER BY created_at DESC LIMIT 100");
 return {draft:parse(r.draft),published:parse(r.published),revision:Number(r.draft_rev),publishedRevision:Number(r.published_rev),history:history.map(r=>({...r})),media:media.map(r=>({...r}))};
}
export async function changeStudio({action,revision,config,versionId},actor){
 const state=await studioState();
 if(revision!==state.revision)throw Object.assign(Error('Someone changed this draft. Reload before saving.'),{status:409});
 if(action==='restore'){const [v]=await query('SELECT config FROM ic_site_versions WHERE id=?',[versionId]);if(!v)throw Error('Revision not found');config=parse(v.config);}
 if(action==='reset')config=defaultSite;
 if(!['save','publish','restore','reset'].includes(action))throw Error('Unsupported operation');
 let value;try{value=JSON.stringify(validateSite(config));}catch(e){throw Object.assign(Error(e.message),{status:400});}const now=new Date().toISOString(),next=revision+1;
 const rows=action==='publish'?await query("UPDATE ic_site_state SET draft=?,published=?,draft_rev=?,published_rev=?,updated_at=? WHERE id='site' AND draft_rev=? RETURNING id",[value,value,next,next,now,revision]):await query("UPDATE ic_site_state SET draft=?,draft_rev=?,updated_at=? WHERE id='site' AND draft_rev=? RETURNING id",[value,next,now,revision]);
 if(!rows.length)throw Object.assign(Error('Draft revision conflict'),{status:409});
 if(action==='publish')await query('INSERT INTO ic_site_versions(id,revision,config,created_at) VALUES(?,?,?,?)',[randomUUID(),next,value,now]);
 await audit(actor,'site-'+action,'site');
 return studioState();
}
