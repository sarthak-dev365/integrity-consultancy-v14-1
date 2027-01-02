'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {getImageProps} from 'next/image';
import {ArrowRight,ArrowUpRight,SlidersHorizontal,ChevronLeft,ChevronRight,Pause,Play,ShieldCheck,Search,MapPin} from 'lucide-react';

export default function RecruitmentDesk({site,slides,compact=false}){
 const {home,banners,theme}=site,hero=home.hero,[current,setCurrent]=useState(0),[paused,setPaused]=useState(!banners.autoplay),[interacting,setInteracting]=useState(false);
 const n=slides.length,index=current%Math.max(n,1),b=slides[index]||hero;
 const image=b.image||hero.image||'/images/enterprise-hero.webp';
 const imageMeta={alt:b.imageAlt||hero.imageAlt||'Education recruitment',sizes:'(max-width: 760px) 92vw, 48vw',width:1536,height:1024,loading:'eager',fetchPriority:index===0?'high':'auto'};
 const desktop=getImageProps({...imageMeta,src:image,unoptimized:image.startsWith('/api/')}).props;
 const mobile=b.mobileImage?getImageProps({...imageMeta,src:b.mobileImage,unoptimized:b.mobileImage.startsWith('/api/')}).props:null;
 useEffect(()=>{if(n<2||paused||interacting||theme.motion==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const id=setInterval(()=>setCurrent(x=>(x+1)%n),banners.intervalSeconds*1000);return()=>clearInterval(id);},[n,paused,interacting,theme.motion,banners.intervalSeconds]);
 return <section className={'v14-hero'+(compact?' compact-hero':'')} aria-label="Education recruitment"><div className="v14-wrap v14-hero-grid">
 <div className="v14-hero-copy" onMouseEnter={()=>setInteracting(true)} onMouseLeave={()=>setInteracting(false)} onFocus={()=>setInteracting(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setInteracting(false);}}>
 <p className="v14-eyebrow">{hero.eyebrow}</p><h1>{b.title} <em>{b.accent}</em></h1><p className="v14-lead">{b.description}</p>
 <div className="v14-actions">{b.primary.label&&<Link href={b.primary.href} className="v14-button v14-primary">{b.primary.label}<ArrowUpRight size={18}/></Link>}{b.secondary.label&&<Link href={b.secondary.href} className="v14-button v14-secondary">{b.secondary.label}<ArrowRight size={18}/></Link>}</div>
 <p className="v14-private"><ShieldCheck size={19}/>{hero.note}</p>
 {n>1&&<div className="v14-carousel" aria-label="Recruitment campaigns"><button type="button" onClick={()=>setCurrent(x=>(x+n-1)%n)} aria-label="Previous message"><ChevronLeft size={18}/></button><span>{index+1} / {n}</span><button type="button" onClick={()=>setCurrent(x=>(x+1)%n)} aria-label="Next message"><ChevronRight size={18}/></button>{banners.autoplay&&<button type="button" onClick={()=>setPaused(x=>!x)} aria-label={paused?'Play messages':'Pause messages'}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}</div>}
 </div><div className="v14-hero-visual"><picture>{mobile&&<source media="(max-width: 760px)" srcSet={mobile.srcSet||mobile.src} sizes={mobile.sizes}/>}<img {...desktop} alt={imageMeta.alt} className={b.imageFit==='contain'?'fit-contain':'fit-cover'}/></picture>{!compact&&hero.caption&&<Link className="v14-photo-link" href={hero.captionHref}>{hero.caption}<ArrowUpRight size={20}/></Link>}</div>
 </div>{hero.search&&<div className="v14-wrap"><form action="/jobs" role="search" aria-label="Search teaching opportunities" className="v14-search"><label><Search size={22}/><span>{hero.keywordLabel}<input name="q" placeholder={hero.keywordPlaceholder}/></span></label><label><MapPin size={22}/><span>{hero.locationLabel}<input name="location" placeholder={hero.locationPlaceholder}/></span></label><button className="v14-button v14-primary">{hero.searchLabel}<ArrowRight size={18}/></button></form><Link className="v14-text-link v141-advanced" href="/jobs"><SlidersHorizontal size={15}/>{hero.advancedLabel}</Link></div>}</section>;
}
