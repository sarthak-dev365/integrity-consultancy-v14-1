import Link from 'next/link';
import {Radio,ArrowUpRight} from 'lucide-react';
import LiveRefresh from './live-refresh';
import {JobCard} from '@/components/site';
export default function FacultyLive({jobs,total,revision,expanded=false}){
 return <section className="ic13-faculty-feed">
  <div className="ic13-workspace-heading"><div><h2><Radio size={22}/> Live teaching vacancies</h2><p>{total} currently published opportunities · Browse before completing your profile.</p></div><Link className="btn navy sm" href={expanded?'/jobs':'/faculty/live-jobs'}>{expanded?'Search all jobs':'View all live jobs'} <ArrowUpRight size={16}/></Link></div>
  <LiveRefresh initialRevision={revision}/>
  {jobs.length?<div className="cards three">{jobs.map(j=><JobCard key={j.id} job={j}/>)}</div>:<div className="panel ic13-empty-feed"><h3>No published roles yet</h3><p>New openings will appear here as soon as the next live check completes.</p><Link href="/jobs" className="text-link">Browse active roles</Link></div>}
 </section>;
}
