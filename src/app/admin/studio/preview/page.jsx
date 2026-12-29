import PreviewNavigation from '@/components/studio/preview-navigation';
import PreviewEditLink from '@/components/studio/preview-edit-link';
import {DisplayMode,ThemeBootstrap} from '@/components/layout/display-controls';
import {themeVariables} from '@/lib/theme.mjs';
import Link from "next/link";
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth.mjs';
import { studioState } from '@/lib/site-store.mjs';
import { Header,Footer } from '@/components/site';
import Experience from '@/components/home/experience';
import WelcomeScreen from '@/components/welcome-screen';
import { isLocal } from '@/lib/db.mjs';
import { publicRecords,placementSummary,publicJobs } from '@/lib/records.mjs';
export const dynamic='force-dynamic';
export const metadata={title:'Private draft preview',robots:{index:false,follow:false}};
export default async function Preview(){const user=await currentUser(await headers());if(!user)redirect('/admin/login');if(user.role!=='admin')redirect(user.role==='employer'?'/employer':'/faculty');const {draft:s}=await studioState();const [jobs,partners,articles,stories]=await Promise.all(['job','partner','blog','testimonial'].map(publicRecords));const [placed,activeCount]=await Promise.all([placementSummary(),publicJobs({limit:1}).then(r=>r.total)]);return <div className={'public-shell v11-corporate v12-corporate v13-corporate v14-corporate ic13-draft-preview font-'+s.theme.font+' motion-'+s.theme.motion} data-display-mode={s.theme.defaultMode} suppressHydrationWarning style={themeVariables(s.theme)}><ThemeBootstrap theme={s.theme}/><PreviewNavigation/><DisplayMode theme={s.theme}/><div className="studio-preview-banner"><strong>Saved draft · Private preview</strong><PreviewEditLink tab="brand" label="Brand & logo"/><PreviewEditLink tab="header" label="Header"/><PreviewEditLink tab="theme" label="Colors"/><PreviewEditLink tab="footer" label="Footer"/><Link href="/admin/studio" target="_top">Open Studio</Link></div><Header site={s}/><main><Experience site={s} jobs={jobs} partners={partners} articles={articles} stories={stories} demo={isLocal()} placed={placed} activeCount={activeCount} preview/></main><div className="ic13-preview-edit-row"><PreviewEditLink tab="footer" label="Edit footer"/><PreviewEditLink tab="social" label="Edit social links"/><PreviewEditLink tab="business" label="Edit contacts"/></div><Footer site={s}/>{s.welcome.enabled&&<WelcomeScreen config={s.welcome} brand={s.brand} preview/>}</div>;}
