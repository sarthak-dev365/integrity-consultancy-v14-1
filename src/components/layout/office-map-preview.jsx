'use client';
import {useState,useId} from 'react';
import {Map,ArrowUpRight} from 'lucide-react';

export default function OfficeMapPreview({address,mapUrl,embedUrl,directionsLabel='Get directions',defaultOpen=false}){
 const [open,setOpen]=useState(defaultOpen),id=useId();
 if(!address||!mapUrl)return null;
 return <div className="office-map">
  <div className="office-map-actions">
   <a className="office-map-link" href={mapUrl} target="_blank" rel="noopener noreferrer">{directionsLabel||'Get directions'} <ArrowUpRight size={14} aria-hidden="true"/></a>
   {embedUrl&&<button className="office-map-toggle" type="button" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}><Map size={15} aria-hidden="true"/>{open?'Hide map':'Show map'}</button>}
  </div>
  <div id={id} hidden={!open} className="office-map-frame">
   {open&&embedUrl&&<iframe src={embedUrl} title={'Google Maps preview: '+address} width="320" height="220" loading="lazy" referrerPolicy="no-referrer" allowFullScreen/>}
  </div>
 </div>;
}
