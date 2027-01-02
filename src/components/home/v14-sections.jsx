import Link from 'next/link';
import Image from 'next/image';
import {ArrowUpRight,ArrowRight,GraduationCap,Building2,Handshake,BookOpen,Users,ShieldCheck,CalendarClock,Check,MapPin,Globe2,UserRoundCheck,Video,Quote,BriefcaseBusiness} from 'lucide-react';
import {JobCard} from '@/components/site';
import {FaqAccordion} from '@/components/layout/faq-accordion';
import LiveJobs from './live-jobs';
import LiveRefresh from './live-refresh';

export function V14Action({item,secondary=false}){return item?.label&&<Link className={'v14-button '+(secondary?'v14-secondary':'v14-primary')} href={item.href}>{item.label}<ArrowUpRight size={18}/></Link>;}
export function Title({data}){return <div className="v14-section-title">{data.eyebrow&&<p className="v14-eyebrow">{data.eyebrow}</p>}<h2>{data.title}</h2>{data.description&&<p>{data.description}</p>}</div>;}
export function TextAction({item}){return item?.label&&<Link className="v14-text-link" href={item.href}>{item.label}<ArrowRight size={17}/></Link>;}
export function Heading({data}){return <div className="v14-heading-row"><Title data={data}/><TextAction item={data.link}/></div>;}
export function Photo({src,alt='',className=''}){return src&&<div className={'v14-section-photo '+className}><Image src={src} alt={alt} fill sizes="(max-width:760px) 92vw, 45vw" unoptimized={src.startsWith('/api/')}/></div>;}
function Section({children,kind='',tint=false}){return <section className={'v14-section v141-content '+kind+(tint?' v141-tint':'')}><div className="v14-wrap">{children}</div></section>;}
function TileList({items,icons=[BookOpen],columns=3}){return <div className={'v141-tile-list v141-cols-'+columns}>{items.map((x,i)=>{const Icon=icons[i%icons.length],contents=<><span className="v141-tile-icon"><Icon size={23}/></span><div className="v141-tile-copy">{x.image&&<Photo src={x.image} alt={x.title}/>}<h3>{x.title}</h3><p>{x.text}</p></div>{x.href&&<ArrowUpRight className="v141-tile-arrow" size={17}/>}</>;return x.href?<Link className="v141-tile" key={i} href={x.href}>{contents}</Link>:<article className="v141-tile" key={i}>{contents}</article>;})}</div>;}
export function V14Desk({hero}){return <div className="v141-desk"><span className="v141-desk-icon"><CalendarClock size={25}/></span><div><h2>{hero.deskTitle}</h2><p>{hero.deskDescription}</p><div className="v141-desk-actions"><V14Action item={hero.deskPrimary}/><TextAction item={hero.deskSecondary}/></div></div></div>;}
export function V14Live({home,jobs,motion,revision,preview,unavailable,activeCount,showDesk}){
 const listed=unavailable?[]:jobs;
 return <section className="v14-live-section"><div className={'v14-wrap v141-live-grid'+(!showDesk?' v141-single':'')}>
 <div className="v14-live-inner">
 <LiveJobs jobs={listed} config={{...home.live,emptyText:unavailable?'Vacancies are temporarily unavailable. Please try again later.':home.live.emptyText}} motion={motion}/>
 <div className="v141-live-meta"><span>{unavailable?'Vacancies temporarily unavailable':activeCount===null?null:activeCount+' active '+(activeCount===1?'role':'roles')}</span>{home.live.publicBrowseLabel&&<span>{home.live.publicBrowseLabel}</span>}</div>
 {!preview&&<LiveRefresh intervalSeconds={home.live.refreshSeconds} initialRevision={revision}/>}
 </div>{showDesk&&<V14Desk hero={home.hero}/>}
 </div></section>;
}
export function V14Audiences({data}){
 return <Section><Title data={data}/><div className="v14-audience-grid">{data.cards.map((x,i)=>{const Icon=i%2?Building2:GraduationCap;return <article key={i} className="v14-audience"><div className="v14-audience-icon"><Icon size={30}/></div>{data.showImages&&<Photo src={x.image} alt={x.title}/>}<h3>{x.title}</h3><p>{x.text}</p>{x.points&&<ul>{x.points.split('\n').filter(Boolean).map((point,j)=><li key={j}><Check size={16}/>{point}</li>)}</ul>}<V14Action item={{label:x.label,href:x.href}} secondary={i%2===1}/></article>;})}</div></Section>;
}
export function V14Institutions({data}){
 const items=data.items.filter(x=>x.image);
 if(!items.length)return null;
 return <Section kind="v14-directory" tint><Heading data={data}/><div className="v14-institution-grid">{items.map((x,i)=><Link key={i} href={x.href} className="v14-institution v14-institution-logo-only" aria-label={'Search published roles at '+x.title} title={x.title}><div className="v14-institution-image"><Image src={x.image} alt={x.title} fill sizes="180px" unoptimized={x.image.startsWith('/api/')}/></div></Link>)}</div><p className="v14-directory-note">{data.notice}</p></Section>;
}
export function V14Services({data}){return <Section><Heading data={data}/><TileList items={data.cards} icons={[GraduationCap,Building2,Handshake,ShieldCheck,Users,BookOpen]}/></Section>;}
export function V14Story({data,footer}){
 return <Section kind="v14-story" tint><div className={'v14-story-grid'+(!data.showImage||!data.image?' v14-no-photo':'')}>{data.showImage&&<Photo src={data.image} alt={data.imageAlt}/>}<div><Title data={data}/>{footer.showAchievements&&<div className="v14-history"><div><strong>{footer.establishedYear}</strong>Established</div><div><strong>{footer.achievementValue}</strong>{footer.achievementLabel}{footer.achievementValue==='15K+'&&footer.achievementLabel==='Jobs'&&<small className="v14-cumulative">Cumulative job opportunities</small>}</div></div>}<V14Action item={data.link} secondary/></div></div></Section>;
}
export function V14Consultation({data}){
 return <Section kind="v14-consult" tint><div className="v14-consult-grid"><div><Title data={data}/><div className="v14-actions"><V14Action item={data.link}/><V14Action item={data.secondary} secondary/></div></div><div className="v141-consult-aside"><Photo src={data.image} alt={data.imageAlt}/><div><CalendarClock size={24}/><div><h3>Career guidance team</h3><p>Request a preferred date and time. The team confirms your appointment separately.</p></div></div></div></div></Section>;
}
export function V14Outcomes({data,trust,placed,activeCount}){return <Section kind="v141-outcomes" tint><div className="v141-split"><div><Title data={data}/><V14Action item={data.link} secondary/></div>{data.showStatistics?<div className="v141-stats"><div><strong>{placed===null?'—':placed.toLocaleString('en-IN')}</strong><span>{data.placedLabel}</span></div><div><strong>{activeCount===null?'—':activeCount.toLocaleString('en-IN')}</strong><span>{data.jobsLabel}</span></div><p>{data.note}</p></div>:<div className="v141-commitments">{[2,1,3].map((i,j)=>{const Icon=[ShieldCheck,GraduationCap,UserRoundCheck][j];return trust.items[i]&&<div key={i}><Icon size={23}/>{trust.items[i].title}</div>;})}</div>}</div></Section>;}
export function V14Categories({data}){return <Section><Heading data={data}/><TileList items={data.cards} icons={[GraduationCap,BookOpen,Building2,Users]} columns={2}/><div className="v141-chips">{data.subjects.map((x,i)=><Link key={i} href={'/jobs?subject='+encodeURIComponent(x.title)}>{x.title}</Link>)}</div></Section>;}
export function V14Locations({data}){return <Section kind="v141-locations" tint><Heading data={data}/><div className="v141-location-list">{data.items.map((x,i)=><Link key={i} href={'/jobs?location='+encodeURIComponent(x.title)}><MapPin size={19}/><strong>{x.title}</strong><ArrowUpRight size={16}/></Link>)}</div></Section>;}
export function V14Process({data}){return <Section><Heading data={data}/><ol className="v141-process">{data.steps.map((x,i)=><li key={i}><span className="v141-step">{String(i+1).padStart(2,'0')}</span><div><h3>{x.title}</h3><p>{x.text}</p></div></li>)}</ol></Section>;}
export function V14Intelligence({data}){return <Section tint><Heading data={data}/><TileList items={data.cards} columns={2} icons={[GraduationCap,UserRoundCheck,ShieldCheck,Video]}/></Section>;}
export function V14Career({data}){return <Section><Heading data={data}/><TileList items={data.cards} icons={[BookOpen,Video,CalendarClock]}/></Section>;}
export function V14Demo({data}){return <Section kind="v141-demo"><div className="v141-callout"><span className="v141-tile-icon"><Video size={29}/></span><Title data={data}/><V14Action item={data.link} secondary/></div></Section>;}
export function V14Partners({data,partners}){return <Section><Heading data={data}/><TileList items={partners.length?partners.slice(0,6).map(r=>({title:r.title,text:r.data.description,href:'/partners'})):data.segments} icons={[Building2,GraduationCap,BookOpen]}/>{!partners.length&&<div className="v141-inline"><p>{data.emptyText}</p><TextAction item={data.link}/></div>}</Section>;}
export function V14Success({data,stories}){return stories.length>0&&<Section tint><Heading data={data}/><div className="v141-tile-list v141-cols-3">{stories.slice(0,3).map(r=><article className="v141-tile" key={r.id}><Quote size={24}/><div><h3>{r.title}</h3><p>{r.data.description||r.data.body||r.data.summary}</p>{r.data.person&&<strong>{r.data.person}</strong>}</div></article>)}</div></Section>;}
export function V14Insights({data,articles}){return <Section tint><Heading data={data}/><TileList items={articles.length?articles.slice(0,3).map(r=>({title:r.title,text:r.data.summary,href:'/blog/'+r.id})):data.tips} icons={[BookOpen]}/></Section>;}
export function V14Questions({data}){return <Section><div className="v141-split v141-faq"><div><Title data={data}/><TextAction item={data.link}/></div><FaqAccordion items={data.items} name="home-faq"/></div></Section>;}
export function V14Community({data}){return <Section><div className="v14-story-grid"><Photo src={data.image} alt="Education community"/><div><Title data={data}/><V14Action item={data.link} secondary/></div></div></Section>;}
export function V14Cta({data}){return <Section kind="v141-cta"><div className="v141-callout"><Title data={data}/><div className="v14-actions"><V14Action item={data.primary}/><V14Action item={data.secondary} secondary/></div></div></Section>;}
export function V14Trust({data}){return <div className="v14-wrap v141-trust">{data.items.map((x,i)=>{const Icon=[Globe2,GraduationCap,ShieldCheck,UserRoundCheck][i%4];return <span key={i}><Icon size={21}/>{x.title}</span>;})}</div>;}
export function V14Vacancies({data:v,jobs,demo,unavailable}){
 const featured=jobs.filter(j=>j.data.featured),urgent=jobs.filter(j=>j.data.urgent);
 const group=(label,list,max)=>list.length>0&&<div className="v141-job-group"><h3>{label}</h3><div className="cards three">{list.slice(0,max).map(j=><JobCard key={j.id} job={j}/>)}</div></div>;
 return <Section kind="v141-vacancies"><Heading data={v}/>{jobs.length?<>{v.image&&<div className="v141-vacancy-poster"><Photo src={v.image} alt={v.imageAlt}/><div><h3>{v.emptyTitle}</h3><p>{v.description}</p><V14Action item={v.link}/></div></div>}{v.showFeatured&&group(v.featuredTitle,featured,3)}{v.showUrgent&&group(v.urgentTitle,urgent,3)}{group(v.latestLabel,jobs,6)}</>:demo&&v.showExampleRoles&&!unavailable&&v.exampleRoles.length?<><p>Example roles · layout preview only. These are not active vacancies.</p><div className="v141-tile-list v141-cols-3">{v.exampleRoles.map((r,i)=><article key={i} className="v141-tile"><BriefcaseBusiness size={24}/><div><h3>{r.title}</h3><p>{r.location} · {r.type} · {r.qualification}</p><TextAction item={{label:'Browse actual vacancies',href:'/jobs'}}/></div></article>)}</div><p>{v.emptyText}</p><V14Action item={{label:v.emptyButton,href:'/register'}}/></>:<div className="v141-vacancy-poster"><Photo src={v.image} alt={v.imageAlt}/><div><h3>{unavailable?'Listings temporarily unavailable':v.emptyTitle}</h3><p>{v.emptyText}</p><div className="v14-actions"><V14Action item={v.link}/><V14Action item={{label:v.emptyButton,href:'/register'}} secondary/></div></div></div>}</Section>;
}
