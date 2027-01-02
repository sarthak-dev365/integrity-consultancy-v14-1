import Link from 'next/link';
import Reviews from './reviews';
import CompactHome from './compact-home';
import Image from 'next/image';
import {ArrowUpRight} from 'lucide-react';
import {V14Live,V14Audiences,V14Institutions,V14Services,V14Story,V14Consultation,V14Desk,V14Outcomes,V14Categories,V14Locations,V14Process,V14Intelligence,V14Career,V14Demo,V14Partners,V14Insights,V14Questions,V14Community,V14Cta,V14Trust,V14Vacancies} from './v14-sections';
import LiveRefresh from './live-refresh';
import PreviewEditLink from '../studio/preview-edit-link';
import RecruitmentDesk from './recruitment-desk';
import SectionMotion from './section-motion';
import BannerCarousel from './banner-carousel';
import {visibleBanners} from '@/lib/enterprise.mjs';
export function Action({item,variant='navy'}){return item?.label&&<Link className={'btn '+variant} href={item.href}>{item.label}<ArrowUpRight size={18}/></Link>;}
export function Picture({src,alt='',className='',priority=false}){return src?<Image className={className} src={src} alt={alt} fill sizes="(max-width: 770px) 100vw, 50vw" priority={priority} unoptimized={src.startsWith('/api/')}/>:null;}
export default function Experience({site,jobs=[],partners=[],articles=[],stories=[],demo=false,unavailable=false,placed=null,activeCount=null,revision=null,preview=false}){
 if(site.home.presentation==='compact')return <CompactHome {...{site,jobs,stories,unavailable,activeCount,revision,preview}}/>;
 const home=site.home,liveEnabled=home.sections.some(s=>s.key==='live'&&s.enabled),showDesk=home.hero.layout==='recruitment-desk'&&home.sections.some(s=>s.key==='hero'&&s.enabled);
 const blocks={
 hero:()=> <>{home.hero.layout==='recruitment-desk'?<RecruitmentDesk site={site} slides={visibleBanners(site)}/>:<BannerCarousel slides={visibleBanners(site)} settings={site.banners} hero={home.hero} motion={site.theme.motion} jobs={jobs}/>} {showDesk&&!liveEnabled&&<div className="v14-wrap v141-standalone-desk"><V14Desk hero={home.hero}/></div>}</>,
 live:()=> <V14Live home={home} jobs={jobs} motion={site.theme.motion} revision={revision} preview={preview} unavailable={unavailable} activeCount={activeCount} showDesk={showDesk}/>,
 audiences:()=> <V14Audiences data={home.audiences}/>,
 services:()=> <V14Services data={home.services}/>,
 vacancies:()=> <V14Vacancies data={home.vacancies} jobs={jobs} demo={demo} unavailable={unavailable}/>,
 outcomes:()=> <V14Outcomes data={home.outcomes} trust={home.trust} placed={placed} activeCount={activeCount}/>,
 story:()=> <V14Story data={home.story} footer={site.footer}/>,
 categories:()=> <V14Categories data={home.categories}/>,
 locations:()=> <V14Locations data={home.locations}/>,
 process:()=> <V14Process data={home.process}/>,
 intelligence:()=> <V14Intelligence data={home.intelligence}/>,
 career:()=> <V14Career data={home.career}/>,
 consultation:()=> <V14Consultation data={home.consultation}/>,
 demo:()=> <V14Demo data={home.demo}/>,
 partners:()=> <V14Partners data={home.partners} partners={partners}/>,
 success:()=> <Reviews data={home.success} stories={stories} motion={site.theme.motion}/>,
 insights:()=> <V14Insights data={home.insights} articles={articles}/>,
 questions:()=> <V14Questions data={home.questions}/>,
 institutions:()=> <V14Institutions data={home.institutions}/>,
 community:()=> <V14Community data={home.community}/>,
 cta:()=> <V14Cta data={home.cta}/>,
 trust:()=> <V14Trust data={home.trust}/>
 };
 return <>{!preview&&!liveEnabled&&<LiveRefresh intervalSeconds={home.live.refreshSeconds} initialRevision={revision} showStatus={false}/>} {home.sections.filter(s=>s.enabled&&(s.key!=='success'||stories.length)).map(s=><SectionMotion key={s.key} id={s.key} kind={s.animation} duration={s.duration} mode={preview?'off':site.theme.motion}>{preview&&<div className="ic13-preview-edit-row"><PreviewEditLink tab="home" section={s.key} label={'Edit '+s.key}/>{s.key==='hero'&&<PreviewEditLink tab="home" section="live" label="Edit live hiring"/>}{s.key==='hero'&&<PreviewEditLink tab="banners" label="Edit campaigns"/>}</div>}{blocks[s.key]()}</SectionMotion>)}</>
}
