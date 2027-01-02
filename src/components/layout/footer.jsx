import Link from 'next/link';
import { MapPin,MessageCircle,ArrowUpRight,Phone,Mail,Clock } from 'lucide-react';
import { Logo } from './logo';
import { waLink } from '@/lib/security.mjs';
import { publicSettings } from '@/lib/settings.mjs';
import { getPublishedSite } from '@/lib/site-store.mjs';
import InstallButton from './install-button';
import {SocialLinks} from './social-links';
import HelpWidget from './help-widget';
import OfficeMapPreview from './office-map-preview';
import { formatCopyright } from '@/lib/office-location.mjs';
export async function Footer({site}){
  const s=site||await getPublishedSite(),settings=await publicSettings(s),wa=s.social.whatsapp&&waLink(settings.whatsapp_number,s.social.whatsappMessage),copyright=formatCopyright(s.footer);
  return <><footer className="footer enterprise-footer prestige-footer v14-footer"><div className="container">
  {s.home.presentation!=='compact'&&s.footer.contactStrip&&<section className="footer-contact-directory"><div className="footer-contact-heading"><div><h2>{s.footer.contactTitle}</h2><p>{s.footer.contactDescription}</p></div><Link href="/contact" className="btn orange">{s.footer.contactFallback}<ArrowUpRight size={17}/></Link></div></section>}
  {s.home.presentation!=='compact'&&s.footer.showAchievements&&<div className="ic9-footer-achievements"><div><strong>{'Since '+s.footer.establishedYear}</strong></div><div><strong>{s.footer.achievementValue+' '+s.footer.achievementLabel}</strong></div></div>}<div className="footer-grid"><div><div className="footer-brand"><Logo brand={s.brand}/></div><p>{s.footer.description}</p>{s.footer.location&&<p className="footer-sub"><MapPin size={15}/>{s.footer.location}</p>}{settings.official_phone&&<a className="footer-contact-link" href={"tel:"+settings.official_phone.replace(/[^+0-9]/g,"")}><Phone size={14}/>{settings.official_phone}</a>}{settings.official_email&&<a className="footer-contact-link" href={"mailto:"+settings.official_email}><Mail size={14}/>{settings.official_email}</a>}{settings.office_address&&<div className="footer-office-location"><div className="footer-office-heading"><MapPin size={16} aria-hidden="true"/><strong>{s.footer.addressLabel}</strong></div><address>{settings.office_address}</address><OfficeMapPreview address={settings.office_address} mapUrl={settings.office_map_url} embedUrl={settings.office_map_embed_url} directionsLabel={s.footer.directionsLabel} defaultOpen={s.footer.showMapPreview}/></div>}{settings.office_hours&&<p className="footer-sub"><Clock size={14}/>{settings.office_hours}</p>}{wa&&<a className="footer-contact-link" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={14}/> WhatsApp us</a>}</div>{s.footer.columns.map((c,i)=><div key={i}><h3>{c.title}</h3>{c.links.map((l,j)=><Link key={j} href={l.href}>{l.label}</Link>)}{i===1&&<Link href="/employer/login">Institution sign in</Link>}</div>)}</div>
  {(s.social.showFooter||s.pwa.enabled)&&<div className="ic11-connect-strip">{s.social.showFooter&&<SocialLinks site={s} settings={settings} preview={!!settings.preview} excludeWhatsApp/>}{s.pwa.enabled&&<InstallButton label={s.pwa.installLabel}/>}</div>}
  <div className="footer-bottom">{copyright&&<span className="footer-copyright">{copyright}</span>}{s.footer.developerEnabled&&s.footer.developerName&&<span className="ic-developer-credit">{s.footer.developerLabel} {s.footer.developerHref?<a href={s.footer.developerHref} target="_blank" rel="noopener noreferrer">{s.footer.developerName}</a>:s.footer.developerName}</span>}<div>{s.footer.legal.map((l,i)=><Link href={l.href} key={i}>{l.label}</Link>)}</div></div></div></footer><HelpWidget config={s.help} phone={settings.official_phone||''} email={settings.official_email||''} whatsapp={wa||''}/></>;
}
