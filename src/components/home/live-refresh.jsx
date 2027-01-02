'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {RefreshCw} from 'lucide-react';
/* A lightweight public revision check refreshes the server-rendered feed,
   keeping all counts, cards, featured jobs and filters on the same snapshot. */
export default function LiveRefresh({intervalSeconds=20,showStatus=true,initialRevision=null}){
 const router=useRouter(),previous=useRef(initialRevision),inFlight=useRef(false),handler=useRef(null);
 const [state,setState]=useState({phase:initialRevision!=null?'snapshot':'checking',at:null});
 useEffect(()=>{
  let stopped=false,controller;
  if(initialRevision!=null)previous.current=initialRevision;
  async function check(force=false){
   if(stopped||inFlight.current||(!force&&document.visibilityState==='hidden'))return;
   inFlight.current=true;controller=new AbortController();
   try{
    const res=await fetch('/api/live-jobs',{cache:'no-store',signal:controller.signal});
    if(!res.ok)throw Error('Feed unavailable');
    const data=await res.json();if(typeof data.revision!=='string')throw Error('Invalid feed');
    if(stopped)return;
    if(force||previous.current!==data.revision)router.refresh();
    previous.current=data.revision;setState({phase:'fresh',at:new Date()});
   }catch(e){if(!stopped&&e.name!=='AbortError')setState(s=>({...s,phase:'error'}));}
   finally{inFlight.current=false;}
  }
  handler.current=()=>check(true);
  const start=initialRevision==null?setTimeout(()=>check(),500):null;
  const timer=setInterval(()=>check(),Math.max(10,Math.min(60,intervalSeconds))*1000);
  const visible=()=>{if(document.visibilityState==='visible')check();};
  window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{stopped=true;controller?.abort();clearTimeout(start);clearInterval(timer);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);handler.current=null;};
 },[intervalSeconds,router,initialRevision]);
 if(!showStatus)return null;
 return <div className="ic13-feed-status" aria-label="Vacancy update status"><span className={'ic13-feed-state '+state.phase}><i/>{state.phase==='error'?'Connection interrupted · retrying':state.phase==='fresh'?'Checked '+state.at.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'})+' IST':state.phase==='snapshot'?'Live vacancies':'Checking latest vacancies…'}</span><button type="button" onClick={()=>handler.current?.()} className="ic13-refresh" aria-label="Refresh vacancies now" title="Refresh vacancies now"><RefreshCw size={15}/></button></div>;
}
