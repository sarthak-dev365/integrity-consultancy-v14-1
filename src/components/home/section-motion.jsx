'use client';
import { useEffect,useRef } from 'react';
export default function SectionMotion({children,kind,id,mode,duration}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;if(!el||kind==='none'||mode==='off'||window.matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver'in window))return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){el.classList.add('section-entered');observer.disconnect();}},{threshold:.08});observer.observe(el);return()=>observer.disconnect();},[kind,mode]);
 return <div ref={ref} className={'home-block block-'+id+' motion-section motion-section-'+kind} style={{'--section-duration':duration+'ms'}}>{children}</div>;
}
