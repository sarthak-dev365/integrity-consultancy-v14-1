'use client';
import {useEffect} from 'react';
export default function PreviewNavigation(){
 useEffect(()=>{
  const handle=e=>{const a=e.target.closest?.('a[href]');if(!a||a.classList.contains('ic13-preview-edit')||a.target==='_top'||a.href.startsWith('mailto:')||a.href.startsWith('tel:'))return;
   if(window.parent!==window){a.target='_blank';a.rel='noopener noreferrer';}
  };
  const submit=e=>{if(window.parent!==window){e.preventDefault();const f=e.target;if(f.action){const url=new URL(f.action,window.location.origin);for(const [k,v] of new FormData(f))if(typeof v==='string')url.searchParams.set(k,v);window.open(url.href,'_blank','noopener,noreferrer');}}};
  document.addEventListener('click',handle,true);document.addEventListener('submit',submit,true);return()=>{document.removeEventListener('click',handle,true);document.removeEventListener('submit',submit,true);};
 },[]);
 return null;
}
