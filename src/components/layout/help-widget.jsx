'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {CircleHelp,X,ArrowUpRight,Phone,Mail,MessageCircle} from 'lucide-react';
export default function HelpWidget({config,phone,email,whatsapp}){
 const [open,setOpen]=useState(false),button=useRef(null),panel=useRef(null),closeButton=useRef(null),path=usePathname(),previous=useRef(path);
 function close(restore=true){setOpen(false);if(restore)button.current?.focus();}
 useEffect(()=>{if(previous.current!==path){previous.current=path;setOpen(false);}},[path]);
 useEffect(()=>{if(!open)return;closeButton.current?.focus();
   function escape(e){if(e.key==='Escape'){setOpen(false);button.current?.focus();}}
   function outside(e){if(!panel.current?.contains(e.target)&&!button.current?.contains(e.target))setOpen(false);}
   document.addEventListener('keydown',escape);document.addEventListener('pointerdown',outside);return()=>{document.removeEventListener('keydown',escape);document.removeEventListener('pointerdown',outside);};
 },[open]);
 if(!config.enabled)return null;
 return <div className={'ic-help-dock dock-'+config.position}>
 {open&&<section id="ic-help-panel" ref={panel} className="ic-help-panel" aria-label={config.title}><header><div><CircleHelp size={24}/><h2>{config.title}</h2></div><button ref={closeButton} type="button" aria-label="Close help" onClick={()=>close()}><X size={21}/></button></header><div className="ic-help-body"><p>{config.description}</p><nav aria-label="Support links">{config.links.map((l,i)=><Link key={i} href={l.href} onClick={()=>close(false)}>{l.label}<ArrowUpRight size={16}/></Link>)}</nav>{((phone&&config.showPhone)||(email&&config.showEmail)||(whatsapp&&config.showWhatsApp))&&<div className="ic-help-contacts">{phone&&config.showPhone&&<a href={'tel:'+phone.replace(/[^+0-9]/g,'')}><Phone size={18}/> Call our team</a>}{email&&config.showEmail&&<a href={'mailto:'+email}><Mail size={18}/> Email us</a>}{whatsapp&&config.showWhatsApp&&<a href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> WhatsApp</a>}</div>}</div></section>}
 <button className="ic-help-trigger" type="button" ref={button} onClick={()=>open?close():setOpen(true)} aria-label={open?'Close help':config.label} aria-expanded={open} aria-controls={open?'ic-help-panel':undefined}>{open?<X size={21}/>:<MessageCircle size={21}/>}<span>{config.label}</span></button></div>;
}
