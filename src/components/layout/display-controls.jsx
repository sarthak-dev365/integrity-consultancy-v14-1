'use client';
import {useEffect,useState,useSyncExternalStore,useLayoutEffect} from 'react';
import {Clock3,Moon,Sun} from 'lucide-react';
import {THEME_KEY,resolvedMode} from '@/lib/theme.mjs';

export function IndiaClock(){
 const [time,setTime]=useState('');
 useEffect(()=>{const fmt=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true});const tick=()=>setTime(fmt.format(new Date()));tick();const id=setInterval(tick,15000);return()=>clearInterval(id);},[]);
 return <span className="ic-india-clock"><Clock3 size={14}/><span>India {time||'IST'}{time&&' IST'}</span></span>;
}
let fallback=null;
const event='ic-v12-theme-change';
function read(theme){let stored=fallback;try{stored=localStorage.getItem(THEME_KEY)||fallback;}catch{}return resolvedMode(theme,stored);}
function subscribe(callback){window.addEventListener('storage',callback);window.addEventListener(event,callback);return()=>{window.removeEventListener('storage',callback);window.removeEventListener(event,callback);};}
function useMode(theme){return useSyncExternalStore(subscribe,()=>read(theme),()=>theme.defaultMode);}
/* The shell is still server-rendered with the configured default. A short, data-only
   bootstrap restores a saved preference before the page is painted; no remote script. */
export function ThemeBootstrap({theme}){
 const script="(function(){try{var s=document.currentScript.parentElement;var m=localStorage.getItem("+JSON.stringify(THEME_KEY)+");if("+JSON.stringify(theme.allowThemeSwitch)+"&&(m==='light'||m==='dark'))s.dataset.displayMode=m;}catch(e){}})();";
 return <script dangerouslySetInnerHTML={{__html:script}}/>;
}
export function DisplayMode({theme}){
 const mode=useMode(theme);
 useLayoutEffect(()=>{const shell=document.querySelector('.v12-corporate');if(shell)shell.dataset.displayMode=read(theme);},[mode,theme]);
 return null;
}
export function ThemeToggle({theme}){
 const mode=useMode(theme),dark=mode==='dark';
 function toggle(){const next=dark?'light':'dark';fallback=next;try{localStorage.setItem(THEME_KEY,next);}catch{}window.dispatchEvent(new Event(event));}
 return <button type="button" className="ic-theme-toggle ic12-theme-toggle" title={dark?'Switch to light mode':'Switch to dark mode'} aria-label="Dark mode" aria-pressed={dark} onClick={toggle}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>;
}
