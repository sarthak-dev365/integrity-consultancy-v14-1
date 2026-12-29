'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Search,BookOpenCheck,Settings2,BriefcaseBusiness,Database} from 'lucide-react';
import {controlGuide} from '@/lib/control-guide.mjs';
export default function ControlGuide(){
 const [q,setQ]=useState(''),[group,setGroup]=useState('All');
 const groups=['All',...new Set(controlGuide.map(x=>x.group))];
 const rows=useMemo(()=>controlGuide.filter(x=>(group==='All'||x.group===group)&&[x.title,x.source,x.description,x.publicPath].join(' ').toLowerCase().includes(q.toLowerCase().trim())),[q,group]);
 return <div className="ic13-guide">
  <div className="ic13-guide-hero"><div><BookOpenCheck size={30}/><h1>Control centre guide</h1><p>Find where each public component or business record is connected, then open its real management screen.</p></div><div className="ic13-guide-quick"><Link href="/admin/studio"><Settings2/> Website Studio</Link><Link href="/admin/jobs"><BriefcaseBusiness/> Manage vacancies</Link><Link href="/admin/hiring-enquiries"><Database/> Hiring enquiries</Link></div></div>
  <div className="ic13-guide-filter"><label><Search size={20}/><input placeholder="Search by section, field, page or module…" value={q} onChange={e=>setQ(e.target.value)}/></label><div className="studio-segment">{groups.map(g=><button key={g} onClick={()=>setGroup(g)} className={g===group?'active':''}>{g}</button>)}</div><span>{rows.length} controls</span></div>
  <div className="ic13-guide-grid">{rows.map(r=><article key={r.title} className="panel"><span className="eyebrow">{r.group}</span><h3>{r.title}</h3><p>{r.description}</p><div className="ic13-guide-source"><strong>Control location</strong><span>{r.source}</span></div><div className="button-row"><Link href={r.route} className="btn navy sm">Open control <ArrowUpRight size={15}/></Link>{r.publicPath&&<a className="btn outline sm" href={r.publicPath} target="_blank" rel="noopener noreferrer">View public page</a>}</div></article>)}</div>
  {!rows.length&&<section className="panel">No matching control. Try a different search.</section>}
  <section className="panel"><h2>Publishing and data flow</h2><p><strong>Website Studio:</strong> Save draft → preview → publish. <strong>Recruitment records:</strong> verified job status and expiry → live listing. The public feed checks for changes while the tab is visible. Private records require the appropriate authenticated role.</p><p>Hosted database, storage, email, scanner, domain, backup, privacy and restore tests must be configured separately. See the included operator documentation.</p></section>
 </div>;
}
