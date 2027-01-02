import Link from 'next/link';
import {ArrowRight,ArrowUpRight, GraduationCap, MapPin, Video, Globe2} from 'lucide-react';
import {categoriesForJob,subjectsForJob,modesForJob} from '@/lib/vacancy.mjs';
import {jobLocation,jobCompensation} from '@/lib/job-presentation.mjs';
import {V14Action,Title,TextAction,V14Story,V14Institutions,Photo,V14Live,V14Services,V14Process,V14Intelligence,V14Career,V14Consultation,V14Community,V14Questions} from './v14-sections';
import CampaignCarousel from './campaign-carousel';
import Reviews from './reviews';
import SectionMotion from './section-motion';
import PreviewEditLink from '../studio/preview-edit-link';
import {visibleBanners} from '@/lib/enterprise.mjs';

function CompactJob({job}){
 const d=job.data,cat=categoriesForJob(d).join(' · '),subject=subjectsForJob(d).join(', '),mode=modesForJob(d).join(' · ');
 return <article className="compact-job-card"><div className="compact-card-category">{cat}{d.urgent&&<span className="pill urgent">Urgent</span>}</div><h3><Link href={'/jobs/'+job.id}>{job.title}</Link></h3>{subject&&<p>{subject}</p>}<p className="compact-card-place"><MapPin size={15}/>{jobLocation(d)}</p>{(mode||d.type)&&<p>{[mode,d.type].filter(Boolean).join(' · ')}</p>}{d.salary&&<strong className="compact-card-salary">{jobCompensation(d)}</strong>}<Link className="v14-text-link" href={'/jobs/'+job.id}>View opportunity<ArrowRight size={16}/></Link></article>;
}
export default function CompactHome({site,jobs,stories,unavailable,activeCount,revision,preview}){
 const {home}=site;
 const edit=key=>preview&&<div className="ic13-preview-edit-row"><PreviewEditLink tab="home" section={key} label={'Edit '+key}/></div>;
 const blocks={
 hero:()=> <>{preview&&<PreviewEditLink tab="banners" label="Edit campaigns"/>}<CampaignCarousel slides={visibleBanners(site)} settings={site.banners} hero={home.hero} motion={site.theme.motion}/></>,
 live:()=> <V14Live home={home} jobs={jobs} motion={site.theme.motion} revision={revision} preview={preview} unavailable={unavailable} activeCount={activeCount} showDesk/>,
 audiences:()=> <section className="v14-section ic-audience-section"><div className="v14-wrap"><Title data={home.audiences}/><div className="ic-audience-grid">{home.audiences.cards.map((x,i)=><Link href={x.href} className="ic-audience-poster" key={i}>{home.audiences.showImages&&<Photo src={x.image} alt=""/>}<div className="ic-audience-copy"><h3>{x.title}</h3><p>{x.text}</p><span>{x.label}<ArrowUpRight size={18}/></span></div></Link>)}</div></div></section>,
 services:()=> <V14Services data={home.services}/>,
 vacancies:()=> <section className="v14-section compact-vacancies"><div className="v14-wrap"><div className="compact-section-head"><div><h2>{home.vacancies.title}</h2><p>{home.vacancies.description}</p></div><V14Action item={home.vacancies.link}/></div>{jobs.length?<div className="compact-job-grid">{jobs.slice(0,6).map(job=><CompactJob key={job.id} job={job}/>)}</div>:<div className="compact-job-empty"><span className="compact-icon"><GraduationCap size={26}/></span><div><h3>{unavailable?'Vacancies temporarily unavailable':'No open positions at the moment'}</h3><p>{unavailable?'Please try again shortly.':home.vacancies.emptyText}</p></div></div>}</div></section>,
 outcomes:()=> <section className="v14-section ic-how"><div className="v14-wrap"><Title data={{eyebrow:home.outcomes.eyebrow,title:home.outcomes.title,description:home.outcomes.description}}/><div className="ic-how-grid">{home.outcomes.steps.map((x,i)=><article key={i}><span>{i+1}</span><div><h3>{x.title}</h3><p>{x.text}</p></div></article>)}</div><TextAction item={home.outcomes.link}/></div></section>,
 story:()=> <V14Story data={home.story} footer={site.footer}/>,
 locations:()=> <section className="v14-section ic-locations"><div className="v14-wrap"><Title data={home.locations}/><div className="ic-location-grid">{home.locations.items.map((x,i)=><Link key={i} href={x.title==='Pan India'?'/jobs':x.href||'/jobs?location='+encodeURIComponent(x.title)}>{x.image&&<Photo src={x.image} alt=""/>}<span>{x.title==='Pan India'?<Globe2 size={20}/>:<MapPin size={20}/>}<strong>{x.title}</strong><ArrowUpRight size={17}/></span></Link>)}</div></div></section>,
 process:()=> <V14Process data={home.process}/>,
 intelligence:()=> <V14Intelligence data={home.intelligence}/>,
 career:()=> <V14Career data={home.career}/>,
 consultation:()=> <V14Consultation data={home.consultation}/>,
 demo:()=> <section className="v14-section compact-demo"><div className="v14-wrap compact-demo-grid"><Photo src={home.demo.image||'/images/classroom-educator.webp'} alt="Illustrative educator preparing a classroom lesson"/><div><span className="compact-icon"><Video size={26}/></span><Title data={home.demo}/><V14Action item={home.demo.link}/><Link className="v14-text-link" href="/login">Already registered? Sign in<ArrowUpRight size={16}/></Link></div></div></section>,
 institutions:()=> <V14Institutions data={home.institutions}/>,
 community:()=> <V14Community data={home.community}/>,
 success:()=> <Reviews stories={stories} data={home.success} motion={site.theme.motion}/>,
 questions:()=> <V14Questions data={home.questions}/>
 };
 return <div className="compact-home ic-premium-home">{home.sections.filter(s=>s.enabled&&blocks[s.key]).map(s=><SectionMotion key={s.key} id={s.key} kind={s.animation} duration={s.duration} mode={preview?'off':site.theme.motion}>{edit(s.key)}{blocks[s.key]()}</SectionMotion>)}</div>;
}
