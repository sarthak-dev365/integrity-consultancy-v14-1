// Local only, outbound HTTPS. Reuses the same guarded per-batch worker; no scan bypass.
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
export const delays={active:15000,idle:30000,error:60000};
export function nextDelay(code,output){
 if(code!==0)return delays.error;
 const match=output.match(/Scan batch finished\. Cleared: (\d+) not cleared: (\d+) cleanup review: (\d+)/);
 return match&&Number(match[1])+Number(match[2])+Number(match[3])===0?delays.idle:delays.active;
}
async function main(){
 const target=process.argv[2];
 if(!['staging','production'].includes(target)||process.argv.length!==3)throw Error('Choose staging or production.');
 let interrupted=false,child=null,failures=0;
 const abort=new AbortController();
 function stop(){if(interrupted)return;interrupted=true;abort.abort();console.log('\nStopping watcher. If interrupted during a scan, review the ticket and re-upload if requested.');}
 process.on('SIGINT',stop);process.on('SIGTERM',stop);
 console.log('AUTOMATIC LOCAL SCAN: '+target.toUpperCase());
 console.log('Keep this window, ClamAV and its local HTTPS gateway open. Use Ctrl+C between batches to stop the watcher. No public listener.');
 console.log('Polling every 15–30 seconds when healthy; 60 seconds after failures. Stop when not needed to conserve free database quota.');
 while(!interrupted){
  let output='';
  const result=await new Promise(resolve=>{
   child=spawn(process.execPath,[fileURLToPath(new URL('./scan-queue.mjs',import.meta.url)),target,'--run'],{stdio:['ignore','pipe','pipe'],env:process.env});
   child.stdout.on('data',b=>{const t=b.toString();output=(output+t).slice(-4000);process.stdout.write(t);});
   child.stderr.pipe(process.stderr,{end:false});
   child.once('error',()=>resolve(1));child.once('exit',c=>resolve(c??1));
  });
  child=null;
  if(interrupted)break;
  failures=result===0?0:failures+1;
  if(failures>=5){console.error('Five consecutive unsuccessful batches. Watch stopped; review scanner, network and queue. No unverified uploads published.');process.exitCode=1;break;}
  const delay=nextDelay(result,output);
  try{await sleep(delay,undefined,{signal:abort.signal});}catch(e){if(e.name!=='AbortError')throw e;}
 }
 console.log('Local scan watcher stopped.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error('Watch stopped safely.');process.exitCode=1;});
