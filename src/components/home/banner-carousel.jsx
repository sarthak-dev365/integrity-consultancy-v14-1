'use client';
import {useState,useEffect} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight,ChevronLeft,ChevronRight,Pause,Play,ShieldCheck,Search,MapPin,SlidersHorizontal} from 'lucide-react';
export default function BannerCarousel({slides,settings,hero,motion}){
 const [current,setCurrent]=useState(0),[paused,setPaused]=useState(!settings.autoplay),[hover,setHover]=useState(false);
 const n=slides.length, index=current%n,b=slides[index];
 useEffect(()=>{if(paused||hover||n<2||motion==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const timer=setInterval(()=>setCurrent(x=>(x+1)%n),settings.intervalSeconds*1000);return ()=>clearInterval(timer);},[paused,hover,n,motion,settings.intervalSeconds]);
 const shift=d=>setCurrent(x=>(x+d+n)%n);
 return <section className="enterprise-hero" aria-label="Recruitment opportunities">
 <div className="container enterprise-hero-inner" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setHover(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHover(false);}}>
 <div className="enterprise-copy" key={'copy'+index}>
 <p className="eyebrow"><span/>{hero.eyebrow}</p>
 <h1>{b.title}<br/><em>{b.accent}</em></h1><p className="enterprise-lead">{b.description}</p>
 <div className="hero-buttons">{b.primary.label&&<Link className="btn orange" href={b.primary.href}>{b.primary.label}<ArrowUpRight size={18}/></Link>}{b.secondary.label&&<Link className="btn outline" href={b.secondary.href}>{b.secondary.label}<ArrowRight size={18}/></Link>}</div>
 <p className="enterprise-note"><ShieldCheck size={18}/>{hero.note}</p>
 </div>
 <div className="enterprise-art">
 <div className={'enterprise-banner '+(b.imageFit==='cover'?'fit-cover':'fit-contain')} key={index}>
 <Image src={b.image} alt={b.imageAlt} fill preload={index===0} sizes="(max-width: 800px) 94vw, 52vw" className={b.mobileImage?'desktop-banner':''} unoptimized={b.image.startsWith('/api/')}/>
 {b.mobileImage&&<Image src={b.mobileImage} alt={b.imageAlt} fill sizes="94vw" className="mobile-banner" unoptimized={b.mobileImage.startsWith('/api/')}/>}
 </div>
 {hero.caption&&<Link className="enterprise-caption" href={hero.captionHref}>{hero.caption}<ArrowUpRight size={18}/></Link>}
 {n>1&&<div className="banner-controls" aria-label="Banner controls"><button type="button" aria-label="Previous banner" onClick={()=>shift(-1)}><ChevronLeft size={19}/></button><div className="banner-dots">{slides.map((_,i)=><button key={i} aria-label={'Show banner '+(i+1)} aria-pressed={index===i} onClick={()=>setCurrent(i)} />)}</div><button type="button" aria-label="Next banner" onClick={()=>shift(1)}><ChevronRight size={19}/></button>{settings.autoplay&&<button type="button" aria-label={paused?'Play banners':'Pause banners'} onClick={()=>setPaused(x=>!x)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>}</div>}
 </div>
 </div>
 {hero.search&&<div className="container enterprise-search"><form action="/jobs" role="search" className="job-search"><label><Search size={23}/><div><span>{hero.keywordLabel}</span><input name="q" placeholder={hero.keywordPlaceholder}/></div></label><label><MapPin size={23}/><div><span>{hero.locationLabel}</span><input name="location" placeholder={hero.locationPlaceholder}/></div></label><button className="btn navy">{hero.searchLabel}<ArrowRight size={18}/></button></form><Link className="advanced-search-link" href="/jobs"><SlidersHorizontal size={15}/>{hero.advancedLabel}</Link></div>}
 </section>;
}
