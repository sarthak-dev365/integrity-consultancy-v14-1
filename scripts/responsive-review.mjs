// Optional Windows browser QA, using the installed Edge or Chrome, never the user's profile.
// Tests localhost only; no logins, cloud credentials or production data.
import {access,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
const base='http://localhost:3000';
const windows=process.platform==='win32';
async function browserPath(){
 const roots=windows?[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean):[];
 const paths=windows?roots.flatMap(root=>[join(root,'Microsoft','Edge','Application','msedge.exe'),join(root,'Google','Chrome','Application','chrome.exe')]):[process.env.IC_REVIEW_BROWSER,'/usr/bin/chromium','/usr/bin/google-chrome'].filter(Boolean);
 for(const path of paths){try{await access(path);return path;}catch{/* next browser */}}
 throw Error('Installed Chrome or Edge not found.');
}
async function until(fn,ms=25000){
 const start=Date.now();while(Date.now()-start<ms){try{const value=await fn();if(value)return value;}catch{/* startup or navigation */}await sleep(250);}
 throw Error('Browser or page readiness timed out.');
}
function rpc(socket){
 let id=0;const pending=new Map();
 socket.addEventListener('message',e=>{try{const data=JSON.parse(e.data);if(!data.id)return;const entry=pending.get(data.id);if(!entry)return;pending.delete(data.id);clearTimeout(entry.timer);if(data.error)entry.reject(Error(data.error.message));else entry.resolve(data.result);}catch{/* non-RPC event */}});
 return (method,params={})=>new Promise((resolve,reject)=>{
  const n=++id,timer=setTimeout(()=>{pending.delete(n);reject(Error('Browser command timed out: '+method));},30000);
  pending.set(n,{resolve,reject,timer});
  try{socket.send(JSON.stringify({id:n,method,params}));}catch(e){pending.delete(n);clearTimeout(timer);reject(e);}
 });
}
let child,socket,call,profile;
try{
 const health=await fetch(base+'/api/health',{signal:AbortSignal.timeout(10000)});
 if(!health.ok||(await health.json()).status!=='ok')throw Error('Start the local staging application at port 3000 first.');
 const browser=await browserPath(),output=resolve('.private','refresh-responsive-review',new Date().toISOString().replace(/[:.]/g,'-'));
 profile=join(output,'profile-'+randomUUID());await mkdir(profile,{recursive:true});
 const exited=new Promise(done=>{
  child=spawn(browser,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
  child.once('exit',done);child.once('error',done);
 });
 const port=await until(async()=>{const raw=await readFile(join(profile,'DevToolsActivePort'),'utf8');const value=Number(raw.split(/\r?\n/)[0]);return Number.isInteger(value)&&value>0&&value<65536?value:null;},15000);
 const page=await until(async()=>{const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list',{signal:AbortSignal.timeout(2000)})).json();return tabs.find(x=>x.type==='page'&&x.webSocketDebuggerUrl);});
 const wsURL=new URL(page.webSocketDebuggerUrl);
 if(wsURL.protocol!=='ws:'||wsURL.hostname!=='127.0.0.1'||Number(wsURL.port)!==port)throw Error('Unexpected browser control endpoint.');
 socket=new WebSocket(wsURL);
 await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('Browser connection timed out.')),10000);socket.addEventListener('open',()=>{clearTimeout(timer);res();},{once:true});socket.addEventListener('error',()=>{clearTimeout(timer);rej(Error('Browser connection failed.'));},{once:true});});
 call=rpc(socket);await call('Page.enable');await call('Runtime.enable');await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 let errors=[];socket.addEventListener('message',e=>{try{const m=JSON.parse(e.data);if(m.method==='Runtime.exceptionThrown')errors.push('Browser exception');}catch{/* ignore */}});
 const plans=[...([320,360,390,430,768,1024,1100,1280,1440].map(width=>['/',width])),...(['/jobs','/about','/contact','/register','/login','/hire-faculty','/consultation','/demo-lectures','/faq','/admin/login','/employer/login'].flatMap(path=>[390,1440].map(width=>[path,width])))];
 const results=[];
 for(const [path,width] of plans){
  errors=[];const height=width<768?844:1000;
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<768});
  const nav=await call('Page.navigate',{url:base+path});if(nav.errorText)throw Error('Navigation failed: '+path);
  await until(async()=>{const r=await call('Runtime.evaluate',{expression:'document.readyState==="complete" && location.pathname==='+JSON.stringify(path),returnByValue:true});return r.result.value===true;},45000);
  await sleep(450);
  const check=(await call('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const w=innerWidth,d=document.documentElement.scrollWidth,footer=document.querySelector('.footer-bottom'),bad=footer&&[...footer.querySelectorAll('a')].some(a=>/whatsapp|wa\\.me/i.test(a.textContent+' '+a.href));return {viewport:w,scrollWidth:d,footerDuplicate:!!bad,hasTitle:!!document.querySelector('h1,h2'),errorPage:!!document.querySelector('nextjs-portal')&&document.body.innerText.includes('Application error'),overflow:d>w+3}})()`})).result.value;
  const passed=!!check&&check.hasTitle&&!check.overflow&&!check.footerDuplicate&&!check.errorPage&&errors.length===0;
  results.push({path,width,...check,exceptions:errors.length,passed});console.log((passed?'PASS':'REVIEW')+' '+path+' @ '+width+'px (content '+(check?.scrollWidth??'?')+'px)');
  if(path==='/'&&[390,1440].includes(width)){
   const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'homepage-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
 }
 // Verify actual drawer interaction and text/background contrast in both themes.
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await call('Page.navigate',{url:base+'/'});
 await until(async()=>(await call('Runtime.evaluate',{expression:'document.readyState==="complete" && !!document.querySelector(".v14-menu-trigger")',returnByValue:true})).result.value===true);
 await sleep(800);
 const evalJS=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
 const menuChecks=[];
 for(const mode of ['light','dark']){
  const current=await evalJS('document.querySelector(".v14-corporate").dataset.displayMode');
  if(current!==mode){
   const toggle=await evalJS('!!document.querySelector(".v14-nav-actions .ic12-theme-toggle")');
   if(!toggle)throw Error('Theme switch disabled; enable in local Studio before the V14 review.');
   await evalJS('document.querySelector(".v14-nav-actions .ic12-theme-toggle").click()');
   await until(async()=>await evalJS('document.querySelector(".v14-corporate").dataset.displayMode')===mode);
  }
  await evalJS('document.querySelector(".v14-menu-trigger").click()');
  await until(async()=>await evalJS('document.querySelector("#v14-mobile-menu").open'));
  const ratio=await evalJS(`(()=>{const el=document.querySelector('#v14-mobile-menu'),a=el.querySelector('nav>a'),lum=c=>{const v=c.match(/[0-9.]+/g).slice(0,3).map(x=>Number(x)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};const x=lum(getComputedStyle(el).backgroundColor),y=lum(getComputedStyle(a).color);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)})()`);
  if(!(ratio>=4.5))throw Error('Drawer contrast below 4.5:1: '+mode);
  const shot=await call('Page.captureScreenshot',{format:'png'});await writeFile(join(output,'mobile-menu-'+mode+'.png'),Buffer.from(shot.data,'base64'));
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await until(async()=>await evalJS('!document.querySelector("#v14-mobile-menu").open'));
  menuChecks.push({mode,ratio,passed:true}); console.log('PASS mobile drawer '+mode+' contrast '+ratio.toFixed(2)+':1, Escape close');
 }
 await writeFile(join(output,'responsive-report.json'),JSON.stringify({pages:results,menuChecks},null,2));
 console.log('Responsive review report: '+join(output,'responsive-report.json'));
 const failed=results.filter(x=>!x.passed).length;
 console.log(failed?'RESPONSIVE REVIEW NEEDS ATTENTION: '+failed:'RESPONSIVE REVIEW: PASSED ('+results.length+' viewport/page checks)');
 if(failed)process.exitCode=1;
 try{await call('Browser.close');}catch{/* browser may close before reply */}
 socket.close();await Promise.race([exited,sleep(4000)]);
}catch(e){console.error('Responsive review stopped: '+e.message);process.exitCode=1;}
finally{
 socket?.close();if(child&&child.exitCode===null)child.kill();
 if(profile&&child?.exitCode!==null)await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
