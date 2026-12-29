// Only Netlify hosted production builds should have production credentials.
// This is defense in depth, not a substitute for host-side Production-only scoping.
if(process.env.NETLIFY==='true'){
 if(process.env.CONTEXT!=='production'||process.env.MALWARE_SCAN_MODE!=='local-queue'||!['public','admin'].includes(process.env.IC_DEPLOYMENT)){
  console.error('Netlify build stopped: a production context and correct queued-scanner configuration are required.');
  process.exitCode=1;
 }else await import('./production-check.mjs');
}
