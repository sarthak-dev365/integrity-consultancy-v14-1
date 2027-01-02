import { query } from './db.mjs';
import { clean, normalizePhone } from './security.mjs';
import { validateData, listRecords, createRecord, jobOpen } from './records.mjs';
import { getCatalog, fieldsWithCatalog } from './catalog-runtime.mjs';
import { subjectsForJob,categoriesForJob,categoryMatches,modesForJob } from './vacancy.mjs';
export const publicMetricPath=(path)=>{
 if(path==='/')return '/';
 if(/^\/jobs\/[a-f0-9-]{36}$/i.test(path)) return path;
 if(/^\/blog\/[a-f0-9-]{36}$/i.test(path)) return '/blog/article';
 return ['/jobs','/hire-faculty','/services','/about','/contact','/categories','/subjects','/locations','/process','/partners','/success-stories','/blog','/whatsapp','/consultation','/demo-lectures','/faq','/register','/login','/privacy-policy','/terms-and-conditions'].includes(path)?path:null;
};
const normalize=x=>String(x??'').toLowerCase().trim();
export function matchFaculty(job,profile){
 const j=job.data,p=profile.data;
 const subject=Array.isArray(p.subjects)&&p.subjects.some(x=>subjectsForJob(j).some(y=>normalize(x)===normalize(y)));
 const category=categoriesForJob(j).some(x=>categoryMatches(p.category,x));
 const experience=Number(p.experience||0)>=Number(j.experience||0);
 const location=[p.city,...(p.locations||[])].some(x=>[j.location,j.city,j.district,j.state].some(y=>normalize(y)&&normalize(x)===normalize(y))||normalize(x)==='pan india')||p.relocate===true;
 const qualification=!j.qualification||normalize(p.qualification).includes(normalize(j.qualification));
 const days={'Immediately':0,'Within one week':7,'Within ten days':10,'Within 30 days':30,'Within 60 days':60};
 const deadline=days[j.joiningWindow]??(j.joiningWindow==='Open to discussion'?Infinity:30);
 const availability=Object.hasOwn(days,p.availability)&&days[p.availability]<=deadline;
 const reasons=[['Subject',subject,35],['Category',category,20],['Experience',experience,20],['Location/relocation',location,15],['Qualification text',qualification,5],['Availability',availability,5]];
 return {score:reasons.reduce((a,[,yes,w])=>a+(yes?w:0),0),reasons:reasons.map(([label,met])=>({label,met})),eligible:subject&&category&&experience};
}
export async function rankCandidates(job){
 if(!jobOpen(job)&&job?.kind!=='job')throw Error('Choose a vacancy');
 const ranked=[];let page=1,total=0,scanned=0;
 do{const batch=await listRecords({kind:'profile',limit:200,page});total=batch.total;for(const p of batch.rows){scanned++;if(!['active','screening','shortlisted','on-hold'].includes(p.status))continue;const match=matchFaculty(job,p);ranked.push({id:p.id,name:p.title,subject:p.data.subjects?.join(', ')||'',experience:p.data.experience,location:p.data.city, ...match});}page++;}while((page-1)*200<Math.min(total,5000));
 ranked.sort((a,b)=>Number(b.eligible)-Number(a.eligible)||b.score-a.score||a.id.localeCompare(b.id));
 return {rows:ranked.slice(0,100),scanned,total};
}
export const csvColumns=['name','mobile','email','whatsapp','category','subjects','qualification','experience','city','locations','organization','currentSalary','salary','notice','availability','relocate','demo','bio'];
export function parseCSV(input){
 if(typeof input!=='string'||input.length>512000)throw Error('CSV must be smaller than 512 KB.');
 const rows=[];let row=[],cell='',quoted=false,closed=false;
 const push=()=>{row.push(cell);cell='';closed=false;};
 for(let i=0;i<input.length;i++){const c=input[i];if(i===0&&c==='\uFEFF')continue;
  if(quoted){if(c==='"'){if(input[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
  if(c==='"'&&!cell&&!closed){quoted=true;continue;}
  if(c===','){push();continue;}
  if(c==='\r'||c==='\n'){if(c==='\r'&&input[i+1]==='\n')i++;push();if(row.some(x=>x.trim()))rows.push(row);row=[];continue;}
  if(closed||c==='"')throw Error('Malformed CSV quoting.');cell+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote.');push();if(row.some(x=>x.trim()))rows.push(row);
 if(rows.length<2||rows.length>101)throw Error('Import 1–100 candidates per batch.');
 const headers=rows.shift().map(x=>x.trim());if(new Set(headers).size!==headers.length||headers.some(x=>!csvColumns.includes(x))||!['name','mobile','email','category','subjects','qualification'].every(x=>headers.includes(x)))throw Error('Use the supplied column template.');
 return rows.map((r,i)=>{if(r.length!==headers.length)throw Error('Wrong column count at row '+(i+2));const raw=Object.fromEntries(headers.map((h,j)=>[h,r[j]]));for(const k of ['subjects','locations'])raw[k]=String(raw[k]||'').split('|').map(x=>x.trim()).filter(Boolean);raw.relocate=['yes','true','1'].includes(normalize(raw.relocate));return raw;});
}
export async function importCandidates(input,commit,actor){
 const rows=parseCSV(input),definitions=fieldsWithCatalog(await getCatalog()),seen=new Set(),emails=new Set(),result=[];
 for(let i=0;i<rows.length;i++){const raw=rows[i];try{
  const data=validateData('profile',raw,definitions);const email=normalize(raw.email);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw Error('Valid email required');
  const mobile=normalizePhone(data.mobile);if(seen.has(mobile)||emails.has(email))throw Error('Duplicate within CSV');seen.add(mobile);emails.add(email);
  if((await query('SELECT id FROM ic_records WHERE unique_key=?',['mobile:'+mobile])).length)throw Error('Mobile already exists');
  const account=await query('SELECT id FROM "user" WHERE LOWER(email)=?',[email]);if(account.length)throw Error('Email already has an account; use existing profile');
  const existing=await listRecords({kind:'profile',q:email,limit:200});if(existing.rows.some(x=>normalize(x.data.email)===email))throw Error('Email already imported');
  if(commit){const r=await createRecord('profile',{title:data.name,data:{...data,email,source:'admin-import',importedAt:new Date().toISOString()},unique:'mobile:'+mobile,status:'screening'},actor);result.push({row:i+2,status:'Imported',id:r.id,name:data.name});}
  else result.push({row:i+2,status:'Ready',name:data.name});
 }catch(e){result.push({row:i+2,status:'Skipped',reason:/unique|duplicate key/i.test(e.message)?'Duplicate record':String(e.message).slice(0,140)});}}
 return result;
}
export function jobStructuredData(job,base){
 if(!jobOpen(job))return null;const d=job.data;
 const text=v=>typeof v==='string'?v.trim():'';
 const locality=text(d.city)||(d.locationMode==='structured'?'':text(d.location)),region=text(d.state);
 const actualLocation=v=>v&&!/^(?:pan[ -]?india|india|anywhere|remote|online|work from home|tbd|location to be confirmed|not specified|multiple locations|other)$/i.test(v);
 // Do not infer an on-site address or applicant geography for remote/online jobs.
 // Such vacancies are still public and included in the sitemap.
 if(/^remote$/i.test(text(d.type))||modesForJob(d).some(mode=>/^online$/i.test(mode))||['remote','pan-india'].includes(d.locationMode))return null;
 const date=text(job.created_at).slice(0,10);
 if(!text(job.title)||!text(d.description)||(!text(d.institution)&&!d.confidential)||
    (!actualLocation(locality)&&!actualLocation(region))||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date)))return null;
 const address={'@type':'PostalAddress',...(actualLocation(locality)?{addressLocality:locality}:{}),...(actualLocation(region)?{addressRegion:region}:{}),addressCountry:(!d.country||d.country==='India')?'IN':d.country};
 return {'@context':'https://schema.org','@type':'JobPosting',title:job.title,description:d.description,datePosted:date,...(d.expiry&&/^\d{4}-\d{2}-\d{2}$/.test(d.expiry)?{validThrough:d.expiry+'T23:59:59+05:30'}:{}),hiringOrganization:{'@type':'Organization',name:d.confidential?'confidential':d.institution},jobLocation:{'@type':'Place',address},...(d.type==='Full-time'?{employmentType:'FULL_TIME'}:d.type==='Part-time'?{employmentType:'PART_TIME'}:d.type==='Contract'?{employmentType:'CONTRACTOR'}:{}),url:new URL('/jobs/'+encodeURIComponent(job.id),base).href,identifier:{'@type':'PropertyValue',name:'Integrity Consultancy',value:job.id}};
}
export const jsonLD=value=>JSON.stringify(value).replaceAll('<','\\u003c');

export async function monitorSummary(){
 const now=Date.now(),cutoff=new Date(now-29*86400000).toISOString().slice(0,10);
 const rows=await query('SELECT day,SUM(views) AS views FROM ic_page_metrics WHERE day>=? GROUP BY day ORDER BY day',[cutoff]);
 const days=Array.from({length:14},(_,i)=>{const day=new Date(now-(13-i)*86400000).toISOString().slice(0,10);return {day,views:Number(rows.find(x=>x.day===day)?.views||0)};});
 const paths=(await query('SELECT path,SUM(views) AS views FROM ic_page_metrics WHERE day>=? GROUP BY path ORDER BY SUM(views) DESC LIMIT 20',[cutoff])).map(x=>({path:x.path,views:Number(x.views)}));
 const samples=(await query('SELECT * FROM ic_monitor_samples ORDER BY checked_at DESC LIMIT 20')).map(x=>({...x}));
 return {total:rows.reduce((n,x)=>n+Number(x.views),0),paths,days,samples};
}
