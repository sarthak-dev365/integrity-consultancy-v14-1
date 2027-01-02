import indiaIndex from './india-location-index.json' with { type: 'json' };

export const indiaStates = indiaIndex;
export const vacancyCategories = ['JEE','JEE Main','JEE Advanced','JEE Main & Advanced','NEET','NDA','Foundation','CBSE','ICSE','State Board','Olympiad','School Education (PRT/TGT/PGT)','Higher Education','Online Education','Academic Leadership','Non-Teaching Staff'];
export const vacancyTypes = ['Full-time','Part-time','Contract','Visiting Faculty','Temporary','Freelance','Internship','Remote'];
export const teachingModes = ['Online','Offline','Hybrid'];
export const salaryKinds = ['Fixed','Range','Up to','Starting from','Negotiable','Not disclosed','Custom'];
export const salaryUnits = ['₹ / month','₹ / year','LPA','₹ / hour','₹ / class'];
export const roundKinds = ['Written test','Demo lecture','Interview','Classroom observation','HR discussion','Document verification','Other'];
export const roundModes = ['Online','Offline','Hybrid','To be confirmed'];
export const jobOptions = (values, extras=[]) => [...new Set([...extras,...(values||[])].filter(x=>typeof x==='string'&&x.trim()&&x!=='Other'))];
const t=(v,max=120)=>typeof v==='string'?v.trim().slice(0,max):'';
const key=v=>t(v,500).toLocaleLowerCase('en-IN');
const unique=values=>[...new Map(values.filter(Boolean).map(v=>[key(v),v])).values()];
const textList=(v,limit=20)=>{if(!Array.isArray(v)||v.length>limit||v.some(x=>typeof x!=='string'||!x.trim()||x.length>120))throw Error('Choose valid options (maximum '+limit+').');return unique(v.map(x=>t(x)));};
const readList=v=>Array.isArray(v)?unique(v.filter(x=>typeof x==='string').map(x=>t(x))):t(v,500)?[t(v,500)]:[];
const readChoices=(d,plural,singular)=>Array.isArray(d[plural])&&d[plural].length?readList(d[plural]):readList(d[singular]);
export const subjectsForJob=d=>readChoices(d,'subjects','subject');
export const categoriesForJob=d=>readChoices(d,'categories','category');
const normalizeMode=v=>/^offline\s*\/\s*classroom$/i.test(v)?'Offline':v;
export const modesForJob=d=>unique(readChoices(d,'workModes','teachingMode').map(normalizeMode));
export const contactForJob=d=>{const v=Object.hasOwn(d,'applicationWhatsapp')?d.applicationWhatsapp:d.contactWhatsapp;return typeof v==='string'&&/^[6-9]\d{9}$/.test(v)?v:'';};

// The older combined catalogue remains compatible with the new separate exam levels.
const categoryGroup=x=>['jee','jee main','jee advanced','jee main & advanced'].includes(key(x));
export const categoryMatches=(a,b)=>key(a)===key(b)||(categoryGroup(a)&&categoryGroup(b)&&(key(a)==='jee main & advanced'||key(b)==='jee main & advanced'||key(a)==='jee'||key(b)==='jee'));

function chosen(raw,options,plural,singular){
 if(!Array.isArray(raw[plural])){
  if(Array.isArray(raw[singular])){
   const list=textList(raw[singular]);
   const other='other'+singular[0].toUpperCase()+singular.slice(1),custom=t(raw[other]);
   if(list.includes('Other')&&(!custom||key(custom)==='other'))throw Error('Please specify the other '+singular+'.');
   const result=unique(list.map(x=>x==='Other'?custom:x));
   if(!result.length)throw Error('Choose at least one '+singular+'.');
   return result;
  }
  const previous=t(raw[singular],500);
  if(!previous||!options.includes(previous))throw Error('Invalid '+singular+'.');
  return [previous];
 }
 const list=textList(raw[plural]);
 const custom=textList(raw['custom'+plural[0].toUpperCase()+plural.slice(1)]||[]);
 if(list.some(x=>!options.includes(x)&&!custom.includes(x))||custom.some(x=>!list.includes(x)||key(x)==='other')||list.some(x=>key(x)==='other')||!list.length)throw Error('Choose at least one '+singular+' or enter a custom value.');
 return list;
}
export function vacancySelections(raw,defs){
 const cats=jobOptions(defs.find(f=>f.name==='category')?.options,vacancyCategories);
 const subs=jobOptions(defs.find(f=>f.name==='subject')?.options);
 // Historical Other is accepted only for legacy rows, not as a new custom value.
 if(!Array.isArray(raw.subjects)&&raw.subject==='Other')subs.push('Other');
 const categories=chosen(raw,cats,'categories','category'), subjects=chosen(raw,subs,'subjects','subject');
 return {categories,subjects,category:categories.join(', '),subject:subjects.join(', ')};
}
export function formatJobLocation(d){
 if(d.locationMode==='remote')return 'Remote / Online';
 if(d.locationMode==='pan-india')return 'Pan India';
 return unique([d.city,d.district,d.state,d.country&&d.country!=='India'?d.country:''].map(x=>t(x))).join(', ')||t(d.location,500)||'Location to be confirmed';
}
export function vacancyLocation(raw){
 const mode=t(raw.locationMode)||'legacy';
 if(!['legacy','structured','remote','pan-india'].includes(mode))throw Error('Invalid location type.');
 if(mode==='legacy'){
  const location=t(raw.location,500);if(!location)throw Error('Location is required.');
  return {locationMode:mode,location,city:t(raw.city),state:t(raw.state),district:t(raw.district),country:t(raw.country)||'India'};
 }
 if(mode==='remote'||mode==='pan-india')return {locationMode:mode,location:mode==='remote'?'Remote / Online':'Pan India',city:'',district:'',state:'',country:'India'};
 const country=t(raw.country),state=t(raw.state),district=t(raw.district),city=t(raw.city);
 if(!country||!state||!district||[country,state,district,city].some(x=>['other','__custom__'].includes(key(x))))throw Error('Choose country, state and district or enter custom names. City is optional.');
 if(country==='India'){
  const known=indiaStates.find(s=>s.name===state);
  if(!known)throw Error('Select a valid Indian state / UT.');
  if(!known.districts.some(d=>d.name===district)&&raw.customDistrict!==true)throw Error('Choose a district in the selected state, or use Other / Custom.');
 }
 const out={locationMode:mode,country,state,district,city,customDistrict:raw.customDistrict===true};
 return {...out,location:formatJobLocation(out)};
}
export function vacancySalary(raw){
 const salaryMode=t(raw.salaryMode)||'Custom';
 if(!salaryKinds.includes(salaryMode))throw Error('Invalid salary type.');
 if(salaryMode==='Custom')return {salaryMode,salary:t(raw.salary,500),salaryPeriod:t(raw.salaryPeriod),salaryMin:'',salaryMax:'',salaryUnit:''};
 if(['Negotiable','Not disclosed'].includes(salaryMode))return {salaryMode,salary:salaryMode,salaryPeriod:'',salaryMin:'',salaryMax:'',salaryUnit:''};
 const unit=t(raw.salaryUnit);if(!salaryUnits.includes(unit))throw Error('Select salary unit.');
 const amount=(value,label)=>{const n=Number(value);if(String(value??'').trim()===''||!Number.isFinite(n)||n<=0||n>1e9)throw Error('Enter a valid '+label+'.');return n;};
 const min=salaryMode==='Up to'?'':amount(raw.salaryMin,'salary amount');
 const max=['Range','Up to'].includes(salaryMode)?amount(raw.salaryMax,'maximum salary'):'';
 if(salaryMode==='Range'&&max<min)throw Error('Maximum salary must be at least minimum salary.');
 const fmt=n=>new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(n);
 const val=salaryMode==='Range'?`${fmt(min)} – ${fmt(max)}`:salaryMode==='Up to'?`Up to ${fmt(max)}`:salaryMode==='Starting from'?`Starting from ${fmt(min)}`:fmt(min);
 return {salaryMode,salary:unit==='LPA'?val+' LPA':val+' '+unit,salaryPeriod:'',salaryMin:min,salaryMax:max,salaryUnit:unit};
}
export function roundsForJob(d){
 if(Array.isArray(d.selectionRounds))return d.selectionRounds;
 const old=readList(d.selectionProcess),entry=(kind,mode='To be confirmed',name='')=>({kind,mode,name,note:''});
 return old.flatMap(x=>{
  const k=key(x);
  if(k==='written test + demo')return [entry('Written test'),entry('Demo lecture')];
  if(k==='classroom demo')return [entry('Demo lecture','Offline')];
  if(/^(online |offline )?written test$/.test(k))return [entry('Written test',k.startsWith('online ')?'Online':k.startsWith('offline ')?'Offline':'To be confirmed')];
  if(/^(online |offline )?demo$/.test(k))return [entry('Demo lecture',k.startsWith('online ')?'Online':k.startsWith('offline ')?'Offline':'To be confirmed')];
  if(k==='interview')return [entry('Interview')];
  return [entry('Other','To be confirmed',x)];
 });
}
export function vacancyModes(raw){
 const list=Array.isArray(raw.workModes)?textList(raw.workModes):Array.isArray(raw.teachingMode)?textList(raw.teachingMode):readList(raw.teachingMode);
 const custom=Array.isArray(raw.customTeachingModes)?textList(raw.customTeachingModes):raw.customTeachingMode===true?readList(raw.teachingMode):[];
 const modes=unique(list.map(normalizeMode));
 if(modes.some(x=>key(x)==='other'||(!teachingModes.includes(x)&&!custom.includes(x))))throw Error('Choose a valid teaching mode or enter a custom value.');
 return modes;
}
export function vacancyRounds(raw){
 if(raw.selectionRounds==null)return roundsForJob(raw);

 if(!Array.isArray(raw.selectionRounds)||raw.selectionRounds.length>10)throw Error('Add up to 10 selection rounds.');
 return raw.selectionRounds.map(r=>{
  if(!r||typeof r!=='object'||Array.isArray(r))throw Error('Invalid selection round.');
  const kind=t(r.kind),mode=t(r.mode),name=t(r.name);
  if(!roundKinds.includes(kind)||!roundModes.includes(mode)||(kind==='Other'&&!name))throw Error('Choose round and mode, or enter a custom round.');
  return {kind,mode,name:kind==='Other'?name:'',note:t(r.note,500)};
 });
}
export function selectionSummary(d){return roundsForJob(d).map(r=>[r.mode==='To be confirmed'?'':r.mode,r.kind==='Other'?r.name:r.kind].filter(Boolean).join(' ')).join(' + ');}
export function vacancyShareText(job,siteUrl){
 const d=job.data||job;
 const lines=[d.urgent?'URGENT FACULTY REQUIREMENT':'',job.title||d.title,`Location: ${formatJobLocation(d)}`,`Subjects: ${subjectsForJob(d).join(', ')}`,`Level: ${categoriesForJob(d).join(', ')}`,d.positions&&`Openings: ${d.positions}`,d.experiencePolicy==='Any'?'Experience: Any':d.experience!==''&&d.experience!=null?`Experience: Minimum ${d.experience} years`:'',d.qualification&&`Qualification: ${d.qualification}`,d.eligibility&&`Eligibility: ${d.eligibility}`,d.salary&&`Salary: ${d.salary}${d.salaryPeriod?' / '+d.salaryPeriod:''}`,modesForJob(d).length>0&&`Teaching mode: ${modesForJob(d).join(', ')}`,d.type&&`Employment: ${d.type}`,selectionSummary(d)&&`Selection process: ${selectionSummary(d)}`,d.joiningWindow&&`Joining: ${d.joiningWindow}`,d.expiry&&`Apply by: ${d.expiry}`,contactForJob(d)&&`Send updated CV on WhatsApp: +91 ${contactForJob(d)}`,job.id&&siteUrl&&`Apply: ${siteUrl.replace(/\/$/,'')}/jobs/${encodeURIComponent(job.id)}`];
 return lines.filter(x=>x!==false&&x!==null&&x!==undefined&&x!=='').join('\n');
}
