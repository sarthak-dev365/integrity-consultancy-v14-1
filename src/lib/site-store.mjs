import { upgradeSeoDefaults } from './seo-defaults.mjs';
import { cache } from 'react';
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
 // The client approved this new office location. Apply it to earlier saved configurations once.
 // Later edits (including hiding the address) and all unrelated settings remain intact.
 if(old.officeLocationVersion!==2){
  cfg.business.address=defaultSite.business.address;
  cfg.business.showOfficeAddress=true;
  cfg.business.useStudioOfficeLocation=true;
  cfg.business.mapUrl='';
  cfg.business.mapEmbedUrl='';
  cfg.officeLocationVersion=2;
 }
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
 // Upgrade only the exact previous default copy/assets; never replace a custom banner or nav.
 const previousLinks=[{label:'Active roles',href:'/jobs'},{label:'Expertise',href:'/categories'},{label:'About',href:'/about'}];
 if(JSON.stringify(old.header?.links)===JSON.stringify(previousLinks))cfg.header.links=structuredClone(defaultSite.header.links);
 const previousHero={image:'/images/enterprise-hero.webp',imageAlt:'Two education professionals walking through a sunlit university atrium',description:'Specialist recruitment for education. We connect subject experts, teachers and academic leaders with institutions across India.',locationPlaceholder:'City or region',primary:{label:'Explore active roles',href:'/jobs'},secondary:{label:'Start a hiring enquiry',href:'/hire-faculty'}};
 for(const [key,value] of Object.entries(previousHero))if(JSON.stringify(old.home?.hero?.[key])===JSON.stringify(value))cfg.home.hero[key]=structuredClone(defaultSite.home.hero[key]);
 if(old.home?.hero?.image===previousHero.image&&old.home?.hero?.imageFit==='contain')cfg.home.hero.imageFit=defaultSite.home.hero.imageFit;
 const priorSuccess={title:'Educator and institution experiences',description:'Read approved feedback from our recruitment community.',emptyText:'Verified experiences will be published here when available.',link:{label:'Share your experience',href:'/contact'}};
 for(const [key,value] of Object.entries(priorSuccess))if(JSON.stringify(old.home?.success?.[key])===JSON.stringify(value))cfg.home.success[key]=structuredClone(defaultSite.home.success[key]);

 // Approved professional release: preserve unrelated CMS data and migrate once.
 // Existing complete layout is still selectable after this version is saved.
 if(old.professionalVersion!==1){
  cfg.professionalVersion=1;
  cfg.home.presentation='compact';
  const previousOrder=['hero','live','audiences','services','vacancies','outcomes','story','categories','locations','process','intelligence','career','consultation','demo','partners','success','insights','questions','institutions','community','cta','trust'];
  if(JSON.stringify(cfg.home.sections.map(x=>x.key))===JSON.stringify(previousOrder))cfg.home.sections=expected.map(s=>cfg.home.sections.find(x=>x.key===s.key)||s);
  cfg.home.outcomes.eyebrow=defaultSite.home.outcomes.eyebrow;
  cfg.home.outcomes.title=defaultSite.home.outcomes.title;
  cfg.home.locations.link={label:'',href:'/locations'};
  cfg.home.hero.search=false;
  if(cfg.home.hero.secondary?.href==='/hire-faculty')cfg.home.hero.secondary.label='';
  cfg.home.hero.deskSecondary={label:'',href:'/register'};
  cfg.home.live.publicBrowseLabel='';
  cfg.home.audiences.showImages=true;
  cfg.header.showIndiaClock=true;
  cfg.footer.contactStrip=false;
  cfg.footer.location='';
  if(['15+','15K+'].includes(cfg.footer.achievementValue)){cfg.footer.achievementValue='15K+';cfg.footer.achievementLabel='Job opportunities';}
  // Only defaults are replaced; actual custom campaign media, locations and copy survive.
  if(!old.banners?.slides?.length||old.banners.slides.every(x=>['/images/education-team.webp','/images/classroom-educator.webp'].includes(x.image))){
   cfg.banners=structuredClone(defaultSite.banners);
  }
  if(!old.home?.hero?.image||['/images/enterprise-hero.webp','/images/recruitment-banner-v141.webp'].includes(old.home.hero.image)){
   cfg.home.hero.image=defaultSite.home.hero.image;
   if(['/images/enterprise-hero.webp','/images/recruitment-banner-v141.webp'].includes(cfg.seo.socialImage))cfg.seo.socialImage=defaultSite.seo.socialImage;
   cfg.banners.mobileImage=defaultSite.banners.mobileImage;
  }
  if(['Our philosophy','OUR PHILOSOPHY',''].includes(cfg.home.story.eyebrow)){cfg.home.story.eyebrow=defaultSite.home.story.eyebrow;cfg.home.story.title=defaultSite.home.story.title;}
  if(['Faculty feedback','Educator and institution experiences'].includes(cfg.home.success.title))cfg.home.success.title=defaultSite.home.success.title;
  if(JSON.stringify(old.home?.locations?.items?.map(x=>x.title))===JSON.stringify(['Delhi NCR','Kota','Jaipur','Mumbai','Bengaluru','Hyderabad','Patna','Pan India']))cfg.home.locations.items=structuredClone(defaultSite.home.locations.items);
 }
 // A location inherited from the old title-only list gets its own correct destination.
 cfg.home.locations.items=cfg.home.locations.items.map(x=>({...x,href:old.home?.locations?.items?.find(y=>y.title===x.title)?.href||'/jobs?location='+encodeURIComponent(x.title)}));
 return validateSite(upgradeSeoDefaults(cfg,old));};
const parse=parseSiteConfig;
// Request-scoped React cache: layouts, metadata and pages share one DB read.
 // This is not a cross-request cache; published CMS content stays current.
const readPublishedSite=cache(async()=>{
 try{const [r]=await query("SELECT published FROM ic_site_state WHERE id='site'");return {site:r?parse(r.published):defaultSite,available:true};}
 catch{return {site:defaultSite,available:false};}
});
export async function getPublishedSite({seo=false}={}){
 const {site,available}=await readPublishedSite();
 return seo&&!available?{...site,seo:{...site.seo,indexing:false}}:site;
}
export async function studioState(){
 await query("INSERT INTO ic_site_state(id,draft,published,draft_rev,published_rev,updated_at) VALUES('site',?,?,0,0,?) ON CONFLICT(id) DO NOTHING",[json(),json(),new Date().toISOString()]);
 const [r]=await query("SELECT * FROM ic_site_state WHERE id='site'");
 const [history,media]=await Promise.all([query("SELECT id,revision,created_at FROM ic_site_versions ORDER BY revision DESC LIMIT 30"),query("SELECT id,name,created_at FROM ic_site_media ORDER BY created_at DESC LIMIT 100")]);
 return {draft:parse(r.draft),published:parse(r.published),revision:Number(r.draft_rev),publishedRevision:Number(r.published_rev),history:history.map(r=>({...r})),media:media.map(r=>({...r}))};
}
export async function changeStudio({action,revision,config,versionId},actor){
 const [state]=await query("SELECT draft_rev FROM ic_site_state WHERE id='site'");
 if(!state||revision!==Number(state.draft_rev))throw Object.assign(Error('Someone changed this draft. Reload before saving.'),{status:409});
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
