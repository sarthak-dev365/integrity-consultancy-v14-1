'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,ChevronLeft,ChevronRight,Pause,Play} from 'lucide-react';
export default function CampaignCarousel({slides,settings,hero,motion}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(!settings.autoplay),[hover,setHover]=useState(false);
 const n=slides.length,current=index%Math.max(n,1),b=slides[current];
 useEffect(()=>{if(n<2||paused||hover||motion==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const t=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%n)},settings.intervalSeconds*1000);return()=>clearInterval(t)},[n,paused,hover,motion,settings.intervalSeconds]);
 if(!b)return null;
 const move=d=>setIndex(i=>(i+d+n)%n);
 return <section className="ic-premium-campaign" aria-label="Education recruitment campaigns" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={()=>setHover(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHover(false)}}>
  <div className="v14-wrap"><div className="ic-campaign-frame">
   <div className="ic-campaign-slide" key={current}>
    {/* Art-direction with a single downloaded image per viewport. Local WebP assets are already compressed. */}
    <picture>{b.mobileImage&&<source media="(max-width: 650px)" srcSet={b.mobileImage}/>}
     <img src={b.image||'/images/ic-campaign-recruitment.webp'} alt={b.imageAlt||''} width="1440" height="960" fetchPriority={current===0?'high':'auto'} style={{objectFit:b.imageFit==='contain'?'contain':'cover'}}/>
    </picture><div className="ic-campaign-shade"/>
    <div className="ic-campaign-copy"><p className="ic-campaign-eyebrow">{hero.eyebrow}</p><h1>{b.title} <em>{b.accent}</em></h1><p>{b.description}</p><div className="ic-campaign-actions">{b.primary.label&&<Link href={b.primary.href}>{b.primary.label}<ArrowUpRight size={18}/></Link>}{b.secondary.label&&<Link href={b.secondary.href} className="ic-campaign-secondary">{b.secondary.label}<ArrowUpRight size={18}/></Link>}</div></div>
   </div>
   {n>1&&<div className="ic-campaign-controls"><button type="button" aria-label="Previous banner" onClick={()=>move(-1)}><ChevronLeft size={20}/></button><div className="ic-campaign-dots">{slides.map((_,i)=><button type="button" key={i} aria-label={'Show banner '+(i+1)} aria-pressed={current===i} onClick={()=>setIndex(i)}/>)}</div><button type="button" aria-label="Next banner" onClick={()=>move(1)}><ChevronRight size={20}/></button>{settings.autoplay&&<button type="button" aria-label={paused?'Play banners':'Pause banners'} onClick={()=>setPaused(p=>!p)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button>}</div>}
  </div></div>
 </section>;
}
