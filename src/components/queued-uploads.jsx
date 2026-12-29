'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ShieldCheck,RefreshCw,Clock3} from 'lucide-react';
const labels={queued:'Awaiting secure scan','processing-offline':'Verification in progress',complete:'Verified and stored','stored-unscanned':'Stored — not malware scanned','processing-fast':'Storing private document',failed:'Not cleared — re-upload',expired:'Expired — re-upload'};
const pending=row=>['queued','processing-offline','processing-fast'].includes(row.state);
const event='ic-private-upload-queued';
export function notifyQueue(endpoint,id){if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent(event,{detail:{endpoint,id}}));}
export default function QueuedUploads({endpoint,fast=false}){
 const router=useRouter(),[rows,setRows]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const refreshRef=useRef(null),routerRef=useRef(router);
 useEffect(()=>{routerRef.current=router;},[router]);
 useEffect(()=>{
  let cancelled=false,timer,controller,active=false,last=new Map(),started=0,recheck=false,submitted=new Set();
  const schedule=ms=>{clearTimeout(timer);timer=setTimeout(check,ms);};
  async function check(){
   if(cancelled||document.visibilityState==='hidden')return;
   if(active){recheck=true;return;}
   active=true;clearTimeout(timer);controller=new AbortController();setBusy(true);
   const timeout=setTimeout(()=>controller.abort(),15000);
   let next=0;
   try{
    const res=await fetch(endpoint+'?action=status',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:controller.signal});
    const data=await res.json();
    if(!res.ok||!Array.isArray(data.rows))throw Error(res.status===429?'Status checks are temporarily limited. Retrying shortly.':'Could not check status. Your private upload remains protected.');
    if(cancelled)return;
    const items=data.rows;
    const completed=items.some(r=>['complete','stored-unscanned'].includes(r.state)&&(['queued','processing-offline','processing-fast'].includes(last.get(r.id))||submitted.has(r.id)));
    setRows(items);setError('');last=new Map(items.map(r=>[r.id,r.state]));for(const item of items)submitted.delete(item.id);
    if(completed)routerRef.current.refresh();
    if(items.some(pending)||submitted.size&&Date.now()-started<120000){if(!started)started=Date.now();next=Date.now()-started<120000?12000:30000;}else{started=0;submitted.clear();}
   }catch(e){
    if(!cancelled){setError(e.name==='AbortError'?'Status check timed out. Retrying shortly.':e.message);next=30000;}
   }finally{
    clearTimeout(timeout);active=false;
    if(!cancelled){setBusy(false);if(recheck){recheck=false;schedule(1000);}else if(next)schedule(next);}
   }
  }
  function notification(e){if(e.detail?.endpoint===endpoint){if(e.detail.id)submitted.add(e.detail.id);started=Date.now();void check();}}
  function visible(){if(document.visibilityState==='visible')void check();else clearTimeout(timer);}
  refreshRef.current=()=>{void check();};
  window.addEventListener(event,notification);document.addEventListener('visibilitychange',visible);
  schedule(0);
  return()=>{cancelled=true;clearTimeout(timer);controller?.abort();refreshRef.current=null;window.removeEventListener(event,notification);document.removeEventListener('visibilitychange',visible);};
 },[endpoint]);
 const waiting=rows?.filter(r=>['queued','processing-offline'].includes(r.state)).length||0;
 const storing=rows?.filter(r=>r.state==='processing-fast').length||0;
 return <div className="ic-scan-panel">
  <div className="ic-scan-header"><strong><ShieldCheck size={19}/> {fast?'Private document status':'Private upload verification'}</strong><button type="button" className="btn outline sm" disabled={busy} onClick={()=>refreshRef.current?.()}><RefreshCw size={15}/>{busy?'Checking…':'Refresh status'}</button></div>
  {waiting>0&&<p role="status"><Clock3 size={15} style={{display:'inline',verticalAlign:'middle'}}/> {waiting} file{waiting===1?'':'s'} awaiting verification. You may leave this page safely. Files stay private until the recruitment team’s scanner clears them. Please do not upload duplicates.</p>}
  {storing>0&&<p role="status">Storing {storing} private document{storing===1?'':'s'} without malware scanning. Refresh before retrying.</p>}
  {error&&<p role="alert">{error}</p>}
  {rows&&<div aria-live="polite">{rows.length?rows.map(r=><div key={r.id} className="ic-scan-row"><div><strong>{r.name}</strong>{pending(r)&&<small>Review deadline: {new Date(r.expiresAt).toLocaleString()}</small>}</div><span className="ic-scan-badge" data-state={r.state}>{pending(r)&&<span className="ic-live-pulse" aria-hidden="true"/>}{labels[r.state]||'Not yet cleared'}</span></div>):<p>No recent uploads.</p>}</div>}
 </div>;
}
