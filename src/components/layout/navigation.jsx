'use client';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {ArrowUpRight, Menu, ChevronDown, X} from 'lucide-react';
import {useRef,useEffect} from 'react';
import {Logo} from './logo';
import {ThemeToggle} from './display-controls';

export function Navigation({site}){
 const pathname=usePathname(), dialog=useRef(null),trigger=useRef(null),desktop=useRef(null);
 const active=url=>url==='/'?pathname==='/':pathname===url||pathname.startsWith(url+'/');
 function close(){if(dialog.current?.open)dialog.current.close();desktop.current?.querySelectorAll('details[open]').forEach(el=>{el.open=false;});}
 function open(){if(!dialog.current?.open)dialog.current?.showModal();}
 useEffect(()=>{
  function outside(e){if(!desktop.current?.contains(e.target))desktop.current?.querySelectorAll('details[open]').forEach(el=>{el.open=false;});}
  function key(e){if(e.key==='Escape'&&!dialog.current?.open){const el=document.activeElement?.closest('details[open]');if(el){el.open=false;el.querySelector('summary')?.focus();}}}
  function resize(){if(window.innerWidth>=1100&&dialog.current?.open)dialog.current.close();}
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);window.addEventListener('resize',resize);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);window.removeEventListener('resize',resize);};
 },[]);
 const compact=site.home.presentation==='compact';
 const links=()=>site.header.links.map(l=><Link key={l.href} href={l.href} aria-current={active(l.href)?'page':undefined} onClick={close}>{l.label}</Link>);
 const menus=()=>site.header.menus.map((m,i)=><details key={i} className="v14-menu"><summary>{m.label}<ChevronDown size={16}/></summary><div>{m.links.map((l,j)=><Link key={j} href={l.href} onClick={close} aria-current={active(l.href)?'page':undefined}>{l.label}<ArrowUpRight size={15}/></Link>)}</div></details>);
 return <header className="v14-nav-header"><div className="v14-wrap v14-nav">
  <Logo brand={site.brand}/>
  <nav ref={desktop} aria-label="Main navigation" className="v14-desktop-nav">{links()}{!compact&&menus()}</nav>
  <div className="v14-nav-actions">{site.theme.allowThemeSwitch&&<ThemeToggle theme={site.theme}/>}<Link className="v14-login" href="/login">{site.header.loginLabel}</Link><Link href="/hire-faculty" className="v14-hire v14-button v14-secondary">{site.header.hiringLabel}</Link><Link href="/register" className="v14-button v14-primary">{site.header.registerLabel}<ArrowUpRight size={17}/></Link><button ref={trigger} className="v14-menu-trigger" type="button" onClick={open} aria-label="Open navigation menu" aria-haspopup="dialog" aria-controls="v14-mobile-menu"><Menu size={24}/></button></div>
 </div>
 {compact&&<div className="ic-mobile-actions"><Link href="/login">{site.header.loginLabel}</Link><Link href="/hire-faculty">{site.header.hiringLabel}</Link><Link href="/register">{site.header.registerLabel}</Link></div>}
 <dialog ref={dialog} id="v14-mobile-menu" className="v14-drawer" aria-labelledby="v14-menu-title" onClick={e=>{if(e.target===e.currentTarget)close();}} onClose={()=>{dialog.current?.querySelectorAll('details[open]').forEach(el=>{el.open=false;});trigger.current?.focus();}}>
 <div className="v14-drawer-inner"><div className="v14-drawer-top"><Logo brand={site.brand} onClick={close}/><button type="button" onClick={close} aria-label="Close navigation menu"><X size={24}/></button></div><h2 id="v14-menu-title">Menu</h2><nav aria-label="Mobile navigation">{links()}{!compact&&menus()}<Link href="/login" onClick={close}>{site.header.loginLabel}</Link><Link href="/register" onClick={close} className="v14-button v14-primary">{site.header.registerLabel}<ArrowUpRight size={18}/></Link><Link href="/hire-faculty" onClick={close} className="v14-button v14-secondary">{site.header.hiringLabel}</Link></nav></div>
 </dialog></header>;
}
