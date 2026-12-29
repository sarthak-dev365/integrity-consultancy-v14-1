'use client';
import { useEffect,useRef,useState } from 'react';
import { ArrowRight,Volume2,VolumeX,X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import styles from '@/styles/welcome/welcome-screen.module.css';
export default function WelcomeScreen({config,brand,preview=false}){
 const ref=useRef(null),pathname=usePathname(),[leaving,setLeaving]=useState(false),[muted,setMuted]=useState(true),timer=useRef(null);
 useEffect(()=>{if((pathname!=='/'&&!preview)||!config.enabled)return;const seen=sessionStorage.getItem('ic-welcome-v7');if(!preview&&config.frequency==='session'&&seen)return;const el=ref.current;if(el&&!el.open)el.showModal();return()=>{clearTimeout(timer.current);if(el?.open)el.close();};},[pathname,config.enabled,config.frequency,preview]);
 function close(play=false){if(leaving)return;if(play&&!muted&&config.sound){try{const a=new Audio('/audio/brand-entry.mp3');a.volume=Math.max(0,Math.min(1,config.volume/100));a.play().catch(()=>{});}catch{}}if(!preview)sessionStorage.setItem('ic-welcome-v7','1');setLeaving(true);timer.current=setTimeout(()=>{ref.current?.close();setLeaving(false);},window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:config.duration);}
 return <dialog ref={ref} className={styles.dialog} aria-labelledby="welcome-title" onCancel={e=>{e.preventDefault();close(false);}}><div className={styles.stage+' '+styles[config.style]+(leaving?' '+styles.leaving:'')} style={{'--duration':config.duration+'ms','--welcome-image':'url("'+config.image+'")'}}><div className={styles.art}/><div className={styles.ring}/><div className={styles.ringTwo}/><button className={styles.skip} onClick={()=>close(false)} aria-label="Skip introduction"><X size={21}/></button><div className={styles.content}><div className={styles.logo}><Image src={brand.logo} alt={brand.name} width={600} height={600} unoptimized/></div><p className={styles.kicker}>{config.eyebrow}</p><h1 id="welcome-title">{config.title}</h1><p className={styles.subtitle}>{config.subtitle}</p><button className={styles.explore} onClick={()=>close(true)}>{config.button}<ArrowRight size={20}/></button>{config.sound&&<button className={styles.sound} onClick={()=>setMuted(x=>!x)} aria-pressed={!muted}>{muted?<VolumeX size={17}/>:<Volume2 size={17}/>} {muted?'Sound off':'Sound on'}</button>}</div></div></dialog>
}
