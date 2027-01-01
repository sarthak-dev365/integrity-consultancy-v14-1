'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Radio,ArrowUpRight,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';
import {subjectsForJob} from '@/lib/vacancy.mjs';
import {jobLocation,jobCompensation,jobBenefits,jobJoining} from '@/lib/job-presentation.mjs';
export default function LiveJobs({jobs,config,motion}){
 const list=jobs.filter(j=>!config.urgentOnly||j.data.urgent).sort((a,b)=>Number(!!b.data.urgent)-Number(!!a.data.urgent));
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(!config.autoplay),[hover,setHover]=useState(false);
 const n=list.length,job=list[index%Math.max(n,1)];
 useEffect(()=>{if(n<2||paused||hover||motion==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const t=setInterval(()=>setIndex(x=>(x+1)%n),config.intervalSeconds*1000);return()=>clearInterval(t);},[n,paused,hover,motion,config.intervalSeconds]);
 return <section className="v7-live" aria-label={config.title}><div className="container v7-live-inner" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setHover(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHover(false)}}>
 <div className="v7-live-label"><Radio size={20}/><div><strong><span className="ic-live-pulse" aria-hidden="true"/>{config.title}</strong><small>{config.description}</small></div></div>
 {job?<Link className="v7-live-job" href={'/jobs/'+job.id}><strong>{job.data.urgent&&<span className="v7-urgent">Urgent</span>} {job.data.noticeText||job.title} · {subjectsForJob(job.data).join(', ')} · {jobLocation(job.data)}</strong><span>{jobCompensation(job.data)} · {jobBenefits(job.data)}{jobJoining(job.data)&&" · Joining: "+jobJoining(job.data)}</span></Link>:<p className="v7-live-empty">{config.emptyText}</p>}
 {n>1&&<div className="v7-ticker-controls"><button type="button" onClick={()=>setIndex(x=>(x+n-1)%n)} aria-label="Previous job"><ChevronLeft size={18}/></button><button type="button" onClick={()=>setPaused(x=>!x)} aria-label={paused?'Play hiring updates':'Pause hiring updates'}>{paused?<Play size={15}/>:<Pause size={15}/>}</button><button type="button" onClick={()=>setIndex(x=>(x+1)%n)} aria-label="Next job"><ChevronRight size={18}/></button></div>}
 <Link className="v7-live-all" href={job?'/jobs/'+job.id:config.link.href}>{job?'View & apply':config.link.label}<ArrowUpRight size={17}/></Link></div></section>;
}
