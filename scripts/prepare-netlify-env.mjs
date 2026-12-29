import {readFileSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {parseEnv} from 'node:util';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function buildNetlifyEnv(e){
  const p=new URL(e.DATABASE_URL),d=new URL(e.DATABASE_URL_UNPOOLED),smtp=new URL(e.SMTP_URL);
  const direct='ep-lively-queen-bs261drx.c-7.ap-southeast-1.aws.neon.tech';
  if(e.DOMAIN!=='integrityconsultancy.in'||e.PUBLIC_HOST!=='apex'||p.hostname!==direct.replace('.c-7','-pooler.c-7')||d.hostname!==direct||
    ![p,d].every(u=>['postgres:','postgresql:'].includes(u.protocol)&&u.pathname==='/integrity_consultancy'&&(!u.port||u.port==='5432')&&u.username&&u.password&&['require','verify-ca','verify-full'].includes(u.searchParams.get('sslmode')))||p.username!==d.username||
    (e.AUTH_SECRET||'').length<32)throw Error('Production domain, database or authentication target mismatch.');
  if(e.B2_BUCKET!=='integrity-consultancy-v13-production'||e.B2_REGION!=='us-east-005'||e.B2_ENDPOINT!=='https://s3.us-east-005.backblazeb2.com'||!e.B2_ACCESS_KEY_ID||!e.B2_SECRET_ACCESS_KEY)throw Error('Production B2 configuration mismatch.');
  if(smtp.protocol!=='smtps:'||smtp.hostname!=='smtp.resend.com'||smtp.port!=='465'||smtp.username!=='resend'||!smtp.password||smtp.search||smtp.hash||smtp.pathname!=='/'&&smtp.pathname!==''||e.EMAIL_FROM!=='no-reply@notify.integrityconsultancy.in')throw Error('Production Resend SMTP configuration mismatch.');
  if(e.MALWARE_SCAN_URL||e.MALWARE_SCAN_TOKEN)throw Error('Do not include local scanner credentials in the cloud import.');
  if(e.FACULTY_RESUME_MODE&&!['scanned','fast-unscanned'].includes(e.FACULTY_RESUME_MODE))throw Error('Invalid faculty resume mode.');
  const common={
    IC_MODE:'production',AUTH_SECRET:e.AUTH_SECRET,DATABASE_URL:e.DATABASE_URL,DATABASE_URL_UNPOOLED:e.DATABASE_URL_UNPOOLED,
    STORAGE_PROVIDER:'b2',B2_BUCKET:e.B2_BUCKET,B2_REGION:e.B2_REGION,B2_ENDPOINT:e.B2_ENDPOINT,B2_ACCESS_KEY_ID:e.B2_ACCESS_KEY_ID,B2_SECRET_ACCESS_KEY:e.B2_SECRET_ACCESS_KEY,
    MALWARE_SCAN_MODE:'local-queue',SMTP_URL:e.SMTP_URL,EMAIL_FROM:e.EMAIL_FROM,REQUIRE_EMAIL_VERIFICATION:'true',
    NEXT_PUBLIC_PUBLIC_URL:'https://integrityconsultancy.in',NODE_VERSION:'24',AWS_LAMBDA_JS_RUNTIME:'nodejs24.x',
  };
  if(e.FACULTY_RESUME_MODE)common.FACULTY_RESUME_MODE=e.FACULTY_RESUME_MODE;
  for(const k of ['WHATSAPP_NUMBER','WHATSAPP_GROUP_URL','OFFICIAL_EMAIL','OFFICIAL_PHONE','OFFICE_ADDRESS','GOOGLE_SITE_VERIFICATION'])if(e[k])common[k]=e[k];
  const result={
    public:{...common,APP_URL:'https://integrityconsultancy.in',IC_DEPLOYMENT:'public'},
    admin:{...common,APP_URL:'https://admin.integrityconsultancy.in',IC_DEPLOYMENT:'admin'},
  };
  return result;
}
export function serializeEnv(e){
  let output='';
  for(const [k,v] of Object.entries(e)){
    if(!/^[A-Z0-9_]+$/.test(k)||typeof v!=='string'||!v||/[\r\n\x00]/.test(v))throw Error('Invalid single-line hosting variable: '+k);
    // dotenv preserves quoted literal strings; ensure exact round-trip, no escaping surprises.
    const literal=/^[A-Za-z0-9_/:.@?%&=+,-]+$/.test(v)?v:!v.includes("'")?"'"+v+"'":!v.includes('"')?'"'+v+'"':null;
    if(literal===null)throw Error('Unsupported value quoting: '+k);
    output+=k+'='+literal+'\n';
  }
  const check=parseEnv(output);
  if(Object.entries(e).some(([k,v])=>check[k]!==v))throw Error('Environment round-trip verification failed.');
  return output;
}
export function prepareNetlifyEnv(input,out){
 const files=buildNetlifyEnv(parseEnv(readFileSync(input,'utf8')));
 const publicText=serializeEnv(files.public),adminText=serializeEnv(files.admin);
 if(existsSync(out))throw Error('Output directory exists. Move it aside for review; no overwrite.');
 mkdirSync(out,{mode:0o700});
 writeFileSync(resolve(out,'public.netlify.env'),publicText,{flag:'wx',mode:0o600});
 writeFileSync(resolve(out,'admin.netlify.env'),adminText,{flag:'wx',mode:0o600});
 return {public:Object.keys(files.public).length,admin:Object.keys(files.admin).length};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const folder=resolve('E:/Tools/Integrity-V13-Vercel-Import');
  const input=process.argv[2]||resolve(folder,'production-input.env.local');
  const out=process.argv[3]||resolve(folder,'NETLIFY-PRIVATE');
  const result=prepareNetlifyEnv(input,out);
  console.log('Production database, B2, SMTP and domain configuration: VERIFIED (format and target only)');
  console.log('Cloud scan mode: private local queue; no local scan token or URL exported.');
  console.log('Public import file created:',result.public,'variables.');
  console.log('Admin import file created:',result.admin,'variables.');
  console.log('Keep both files private. Do not upload to chat, GitHub, or Deploy Preview contexts.');
 }catch{console.error('Netlify import preparation stopped. Check the production input fields and that output folder does not exist. No secrets printed.');process.exitCode=1;}
}
