// Isolated B2-only check. No auth, database, candidate documents or malware-scan bypass.
// Run with: node --env-file=.env.b2.local scripts/b2-check.mjs
import { randomUUID } from 'node:crypto';
import { signObject,fetchObject,deleteObject,listB2ObjectVersions,readBounded,validateObjectConfiguration } from '../src/lib/object-storage.mjs';
const config=process.env,provider='b2';
if(config.B2_BUCKET!=='integrity-consultancy-v13-staging'||config.B2_REGION!=='us-east-005'||config.B2_ENDPOINT!=='https://s3.us-east-005.backblazeb2.com'){
  console.error('ABORTED: expected exact staging bucket, region and endpoint. No requests made.');
  process.exit(1);
}
const key='incoming/'+randomUUID();
const options={provider,config};
const say=(msg)=>console.log(msg);
let attempted=false,success=false;
try{
  validateObjectConfiguration(provider,config);
  say('B2 staging configuration: VALID');
  // Two versions of the same random synthetic key exercise permanent version deletion.
  for(const sample of ['Integrity synthetic check v1','Integrity synthetic check v2']){
    const bytes=Buffer.from(sample);
    attempted=true;
    await fetchObject('PUT',key,{...options,body:bytes,type:'application/octet-stream',size:bytes.length});
  }
  say('B2 synthetic uploads: PASS');
  const expected=Buffer.from('Integrity synthetic check v2');
  const actual=await readBounded(await fetchObject('GET',key,options),expected.length);
  if(!actual.equals(expected))throw Error('Readback differs.');
  say('B2 signed download and readback: PASS');
  const anonymous=new URL(signObject('GET',key,options));
  anonymous.search='';
  const response=await fetch(anonymous,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(![401,403,404].includes(response.status))throw Error('Anonymous access was not denied as expected.');
  await response.body?.cancel();
  say('B2 unsigned access denied: PASS');
  const listing=await listB2ObjectVersions(key,{config});
  if(listing.versions.length!==2||listing.truncated)throw Error('Expected exactly two synthetic versions.');
  say('B2 object version listing: PASS');
  success=true;
}catch(e){
  // All scripted messages are sanitized; do not output request URLs, raw errors or credentials.
  const message=String(e.message);
  const safe=/^(B2 private object storage (?:request failed \(\d+\)|network request failed|configuration incomplete or invalid)\.|Readback differs\.|Anonymous access was not denied as expected\.|Expected exactly two synthetic versions\.|Invalid B2 version listing\.|Invalid B2 version list state\.|Invalid B2 object version\.|Unsupported B2 version listing\.)$/;
  console.error('B2 check failed:',safe.test(message)?message:'Network/configuration or unexpected API response; inspect privately.');
}
finally{
  if(attempted){
    try{
      await deleteObject(key,options);
      const listing=await listB2ObjectVersions(key,{config});
      if(listing.versions.length||listing.truncated)throw Error('Cleanup incomplete.');
      say('B2 permanent deletion of synthetic versions: PASS');
    }catch{
      success=false;
      console.error('B2 cleanup not verified. Check ONLY this synthetic object in the staging bucket:',key);
    }
  }
}
if(!success)process.exitCode=1;
else say('B2 storage connectivity: PASSED (not a production launch or malware-scanning test)');
