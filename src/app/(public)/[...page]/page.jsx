import {ReviewCard} from '@/components/home/reviews';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight,GraduationCap,Building2,Users,Search,Handshake,FileText,MessageCircle,MapPin,CheckCircle2 } from 'lucide-react';
import { PageIntro,Empty } from '@/components/site';
import { FaqAccordion } from '@/components/layout/faq-accordion';
import { ContactCards } from '@/components/layout/contact-cards';
import { Picture,Action } from '@/components/home/experience';
import { RecordForm } from '@/components/forms';
import { getCatalog,fieldsWithCatalog } from '@/lib/catalog-runtime.mjs';
import { publicRecords } from '@/lib/records.mjs';
import { waLink } from '@/lib/security.mjs';
import { publicSettings } from '@/lib/settings.mjs';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { PUBLIC_PAGES } from '@/lib/seo-policy.mjs';
import { jsonLD } from '@/lib/elite.mjs';
import { pageMetadata,breadcrumbs } from '@/lib/site-seo.mjs';
export const dynamic='force-dynamic';
const routes=PUBLIC_PAGES.filter(key=>key!=='jobs');
const icons=[GraduationCap,Building2,Users,Search,Handshake,FileText];
export async function generateMetadata({params}){const {page}=await params;return page.length===1&&routes.includes(page[0])?pageMetadata(page[0]):{title:'Page not found',robots:{index:false,follow:false}};}
export default async function Page({params}){
 const {page}=await params,key=page[0];if(page.length!==1||!routes.includes(key))notFound();
 const site=await getPublishedSite(),p=site.pages[key];
 const needsCatalog=['categories','subjects','locations','hire-faculty','contact','consultation'].includes(key);
 const [catalog,settings]=await Promise.all([needsCatalog?getCatalog():null,['contact','whatsapp'].includes(key)?publicSettings(site):null]);
 const fields=catalog?fieldsWithCatalog(catalog):null;
 let content=null;
 const cta=p.ctaLabel&&<Action item={{label:p.ctaLabel,href:p.ctaHref}}/>;

 const items=p.items.map((x,i)=><div className="value-row" key={i}><CheckCircle2 size={20}/><div><strong>{x.title}</strong>{x.text&&<p>{x.text}</p>}</div></div>);
 if(key==='about')content=<div className="ic-about"><div className="ic-about-lead"><article className="editorial-article prose"><h2>{p.heading}</h2><p>{p.body}</p>{site.footer.showAchievements&&<div className="about-facts"><div><strong>{site.footer.establishedYear}</strong><span>Established</span></div><div><strong>{site.footer.achievementValue}</strong><span>{site.footer.achievementLabel}</span>{site.footer.achievementValue==='15K+'&&site.footer.achievementLabel==='Jobs'&&<small className="v14-cumulative">Cumulative job opportunities</small>}</div></div>}{cta}</article><figure className="ic-about-photo"><Picture src={p.image||site.home.story.image||'/images/elite-campus.webp'} alt={site.home.story.imageAlt||'Illustrative education professionals'}/></figure></div><section className="ic-about-values"><h2>{p.sideHeading}</h2>{p.sideText&&<p>{p.sideText}</p>}<div>{items}</div></section></div>;
 if(['services','employer-services','career-services'].includes(key))content=<><div className="service-feature"><div>{p.heading&&<h2>{p.heading}</h2>}{p.body&&<p>{p.body}</p>}{cta}</div></div><div className="cards three">{p.items.map((x,i)=>{const Icon=icons[i%icons.length];return <article key={i} className="category-card"><div className="category-icon"><Icon/></div><h3>{x.title}</h3><p>{x.text}</p>{p.ctaLabel&&<Link href={p.ctaHref} className="text-link">{p.ctaLabel}<ArrowRight size={17}/></Link>}</article>})}</div></>;
 if(['categories','subjects','locations'].includes(key)){const values=key==='categories'?catalog.categories:key==='subjects'?catalog.subjects:catalog.locations,filter=key==='categories'?'category':key==='subjects'?'subject':'location';content=<><div className="service-feature"><div>{p.heading&&<h2>{p.heading}</h2>}{p.body&&<p>{p.body}</p>}{cta}</div></div><div className="cards three">{values.map(v=><Link className="category-card" key={v} href={'/jobs?'+filter+'='+encodeURIComponent(v)}><div className="category-icon">{key==='locations'?<MapPin/>:<GraduationCap/>}</div><h3>{v}</h3><span>Browse opportunities <ArrowRight size={16}/></span></Link>)}</div></>;}
 if(['hire-faculty','contact'].includes(key))content=<div className="content-grid"><div className="panel"><h2>{p.formTitle}</h2>{p.body&&<p>{p.body}</p>}<p>Fields marked with an asterisk are required.</p><RecordForm fields={fields[key==='hire-faculty'?'hiring':'contact'].map(f=>({...f,label:p.fieldLabels[f.name]||f.label}))} operation={key==='hire-faculty'?'hiring':'contact'} consent label={p.submitLabel}/></div><aside className="panel"><h3>{p.sideHeading}</h3><p>{p.sideText}</p>{items}{key==='contact'&&<ContactCards site={site} settings={settings} context="page"/>}{cta}</aside></div>;
 if(key==='consultation')content=<div className="content-grid"><div className="panel"><h2>{p.formTitle}</h2><p>{p.body}</p><RecordForm fields={fields.consultation.filter(f=>!['scheduled','staffNote'].includes(f.name)).map(f=>({...f,label:p.fieldLabels[f.name]||f.label}))} operation="consultation" consent label={p.submitLabel}/></div><aside className="panel"><h3>{p.sideHeading}</h3><p>{p.sideText}</p>{items}{cta}</aside></div>;
 if(key==='demo-lectures')content=<div className="content-grid"><article className="panel prose"><h2>{p.heading}</h2><p>{p.body}</p>{cta}<div className="hero-buttons"><Link className="btn outline" href="/register">Create faculty account</Link><Link className="btn outline" href="/login">Sign in</Link></div></article><aside className="panel">{items}</aside></div>;
 if(key==='process')content=<><div className="service-feature"><div>{p.heading&&<h2>{p.heading}</h2>}{p.body&&<p>{p.body}</p>}{cta}</div></div><div className="steps process">{p.items.map((x,i)=><div className="step" key={i}><span className="step-counter">{String(i+1).padStart(2,'0')}</span><h3>{x.title}</h3><p>{x.text}</p></div>)}</div></>;
 if(['partners','success-stories','blog','whatsapp'].includes(key)){
  const kind={partners:'partner','success-stories':'testimonial',blog:'blog',whatsapp:'group'}[key];let records=[];try{records=await publicRecords(kind);}catch{}
  const wa=key==='whatsapp'&&site.social.whatsapp&&waLink(settings.whatsapp_number,site.social.whatsappMessage);
  content=<><div className="service-feature"><div>{p.heading&&<h2>{p.heading}</h2>}{p.body&&<p>{p.body}</p>}{items}{cta}{key==='success-stories'&&<Link className="btn outline" href="/faculty/feedback">Share your feedback</Link>}{key==='whatsapp'&&<div className="hero-buttons">{wa&&<a href={wa} className="btn navy" target="_blank" rel="noopener noreferrer"><MessageCircle/>Chat on WhatsApp</a>}{settings.whatsapp_group_url?.startsWith('https://chat.whatsapp.com/')&&<a href={settings.whatsapp_group_url} className="btn outline" target="_blank" rel="noopener noreferrer">Join community<ArrowRight size={16}/></a>}</div>}</div></div>{records.length?<div className="cards three">{records.map(r=>r.kind==='testimonial'?<ReviewCard key={r.id} record={r}/>:<article key={r.id} className="category-card"><h3>{r.title}</h3><p>{r.data.summary||r.data.description||r.data.body}</p>{r.kind==='testimonial'&&<div className="feedback-attribution"><strong>{r.data.person}</strong>{r.data.facultyRole&&<span>{r.data.facultyRole}</span>}{r.data.feedbackStage&&<span>{r.data.feedbackStage}</span>}</div>}{r.kind==='blog'&&<Link className="text-link" href={'/blog/'+r.id}>Read article <ArrowRight size={16}/></Link>}{r.data.url?.startsWith('https://')&&<a className="text-link" href={r.data.url} target="_blank" rel="noopener noreferrer">{r.kind==='group'?'Join group':'Visit website'}<ArrowRight size={16}/></a>}</article>)}</div>:<Empty title="Updates coming soon" description="Approved information will appear here when published." url="/contact" label="Contact us"/>}</>;
 }
 if(key==='faq')content=<div className="content-grid"><FaqAccordion items={p.items} name="page-faq"/><aside className="panel"><h3>{p.sideHeading||'Need more assistance?'}</h3><p>{p.sideText||'Our team can help with your questions.'}</p>{cta||<Action item={{label:'Contact our team',href:'/contact'}}/>}</aside></div>;
 if(['privacy-policy','terms-and-conditions'].includes(key))content=<article className="panel prose"><div className="feedback">Draft — requires client and legal review before launch.</div><h2>{p.heading}</h2><p>{p.body}</p>{p.items.map((x,i)=><div key={i}><h3>{x.title}</h3><p>{x.text}</p></div>)}</article>;
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbs(site,[[p.title,"/"+key]]))}}/><PageIntro title={p.title} eyebrow={p.eyebrow||p.title} description={p.description}/><section className="section container compact-page">{content}{p.image&&key!=='about'&&<figure className="compact-page-media"><Picture src={p.image} alt={p.title}/></figure>}</section></>;
}
