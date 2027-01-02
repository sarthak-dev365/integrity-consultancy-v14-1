import Link from 'next/link';
import { Phone,Mail,MapPin,Clock3,MessageCircle,ExternalLink } from 'lucide-react';
import {waLink} from '@/lib/security.mjs';
import OfficeMapPreview from './office-map-preview';
export function ContactCards({site,settings,context='footer'}){
  const p=settings.preview;
  const f=site.footer;
  const whatsapp=site.social.whatsapp&&waLink(settings.whatsapp_number,site.social.whatsappMessage);
  const phone=settings.official_phone||settings.alternate_phone;
  const alternate=settings.official_phone?settings.alternate_phone:'';
  const rows=[
    {key:'phone',Icon:Phone,label:f.phoneLabel,real:phone,example:p?.phone,href:phone?'tel:'+phone.replace(/[^+0-9]/g,''):'',extra:alternate,extraHref:alternate?'tel:'+alternate.replace(/[^+0-9]/g,''):''},
    {key:'email',Icon:Mail,label:f.emailLabel,real:settings.official_email,example:p?.email,href:settings.official_email?'mailto:'+settings.official_email:''},
    {key:'address',Icon:MapPin,label:f.addressLabel,real:settings.office_address,example:p?.address,href:settings.office_address?settings.office_map_url:'',caption:f.directionsLabel,external:true},
    {key:'whatsapp',Icon:MessageCircle,label:f.whatsappTitle,real:whatsapp?settings.whatsapp_number:'',example:site.social.whatsapp?p?.whatsapp:'',href:whatsapp,external:true},
    {key:'hours',Icon:Clock3,label:f.hoursLabel,real:settings.office_hours,example:p?.hours},
  ].filter(r=>r.real||r.example);
  if(!rows.length&&context==='page')return null;
  return <div className={'contact-directory contact-directory-'+context}>
    {rows.map(({key,Icon,label,real,example,href,caption,external,extra,extraHref})=><div className={'contact-tile contact-'+key} key={key}><div className="contact-tile-icon"><Icon size={21} strokeWidth={1.8}/></div><div className="contact-tile-copy"><span className="contact-tile-label">{label}</span>{real?<>{href&&!caption?<a href={href} {...(external?{target:'_blank',rel:'noopener noreferrer'}:{})}>{real}{external&&<ExternalLink size={13}/>}</a>:<strong>{real}</strong>}{key==='address'&&href&&<OfficeMapPreview address={real} mapUrl={href} embedUrl={settings.office_map_embed_url} directionsLabel={caption}/>}{extra&&<a href={extraHref}>{extra}</a>}</>:<><strong>{example}</strong><span className="sample-label">Sample · not connected</span></>}</div></div>)}
    {!rows.length&&<Link href="/contact" className="btn outline">Send an enquiry</Link>}
  </div>
}
