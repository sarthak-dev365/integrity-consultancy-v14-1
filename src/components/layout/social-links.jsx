import {Linkedin,Facebook,Instagram,Youtube,Twitter,Send,MessageCircle} from 'lucide-react';
import {waLink} from '@/lib/security.mjs';
export function SocialLinks({site,settings,preview=false,excludeWhatsApp=false}){
  const links=[['linkedin','LinkedIn',Linkedin],['facebook','Facebook',Facebook],['instagram','Instagram',Instagram],['youtube','YouTube',Youtube],['x','X',Twitter],['telegram','Telegram',Send]].map(([key,label,Icon])=>({url:site.social[key],label,Icon,key}));
  if(site.social.whatsapp&&!excludeWhatsApp)links.push({url:waLink(settings.whatsapp_number,site.social.whatsappMessage),label:'WhatsApp',Icon:MessageCircle,key:'whatsapp'});
  const samples={linkedin:'https://www.linkedin.com/',facebook:'https://www.facebook.com/',instagram:'https://www.instagram.com/',youtube:'https://www.youtube.com/',x:'https://x.com/',telegram:'https://telegram.org/'};
  const showSamples=site.social.showPlaceholderLinks;
  const shown=links.filter(x=>x.url||preview||showSamples);
  return shown.length?<div className="social-directory"><div className="social-links" aria-label="Social media">{shown.map(({url,label,Icon,key})=>url?<a key={key} data-platform={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon size={18} strokeWidth={1.8}/></a>:showSamples&&samples[key]?<a key={key} data-platform={key} className="social-preview-link" href={samples[key]} target="_blank" rel="noopener noreferrer" title={label+' platform website — official profile not configured'} aria-label={label+' platform website (official profile not configured)'}><Icon size={18} strokeWidth={1.8}/></a>:<span key={key} className="social-preview" aria-label={label+' sample only'} title={label+' — not connected'}><Icon size={18} strokeWidth={1.8}/></span>)}</div></div>:null;
}
