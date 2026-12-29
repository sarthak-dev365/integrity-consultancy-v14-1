import {spawn} from 'node:child_process';
try{
 const e=process.env,p=new URL(e.DATABASE_URL),d=new URL(e.DATABASE_URL_UNPOOLED);
 if(p.hostname!=='ep-steep-flower-bs5umbok-pooler.c-7.ap-southeast-1.aws.neon.tech'||d.hostname!=='ep-steep-flower-bs5umbok.c-7.ap-southeast-1.aws.neon.tech'||p.pathname!=='/integrity_consultancy'||d.pathname!==p.pathname||e.B2_BUCKET!=='integrity-consultancy-v13-staging'||e.B2_REGION!=='us-east-005'||e.B2_ENDPOINT!=='https://s3.us-east-005.backblazeb2.com'||!e.B2_ACCESS_KEY_ID||!e.B2_SECRET_ACCESS_KEY||(e.AUTH_SECRET||'').length<32||e.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error('Wrong staging target.');
 Object.assign(e,{IC_MODE:'production',IC_DEPLOYMENT:'combined',APP_URL:'http://localhost:3000',NEXT_PUBLIC_PUBLIC_URL:'http://localhost:3000',STORAGE_PROVIDER:'b2',MALWARE_SCAN_MODE:'local-queue',FACULTY_RESUME_MODE:process.argv.includes('--fast-resume')?'fast-unscanned':'scanned',MALWARE_SCAN_URL:'',MALWARE_SCAN_TOKEN:'',REQUIRE_EMAIL_VERIFICATION:'false',SMTP_URL:'',EMAIL_FROM:'',RESUME_EXTRACT_URL:'',RESUME_EXTRACT_TOKEN:'',NODE_ENV:'development'});
 console.log('STAGING Neon / B2 verified. Faculty resume mode: '+e.FACULTY_RESUME_MODE+'. Other uploads await local-worker scan. No production targets.');
 const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','-H','localhost','-p','3000'],{stdio:'inherit',env:e});
 child.once('exit',code=>{process.exitCode=code??1;});
 child.once('error',()=>{console.error('Next startup failed.');process.exitCode=1;});
}catch{console.error('Staging startup stopped: environment target mismatch.');process.exitCode=1;}
