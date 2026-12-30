import {liveJobRevision} from '@/lib/live-jobs.mjs';
import {jsonLD} from '@/lib/elite.mjs';
import {homeMetadata,identitySchema} from '@/lib/site-seo.mjs';
import Experience from '@/components/home/experience';
import { isLocal } from '@/lib/db.mjs';
import { publicRecords,placementSummary } from '@/lib/records.mjs';
import { getPublishedSite } from '@/lib/site-store.mjs';
export const dynamic='force-dynamic';
export async function generateMetadata(){return homeMetadata(await getPublishedSite({seo:true}));}
export default async function Home(){const site=await getPublishedSite();let jobs=[],unavailable=false;try{jobs=await publicRecords('job');}catch{unavailable=true;}const [partners,articles,stories,placed,feed]=await Promise.all([publicRecords('partner').catch(()=>[]),publicRecords('blog').catch(()=>[]),publicRecords('testimonial').catch(()=>[]),placementSummary().catch(()=>null),liveJobRevision().catch(()=>null)]);return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(identitySchema(site))}}/><Experience site={site} jobs={jobs} partners={partners} articles={articles} stories={stories} demo={isLocal()} unavailable={unavailable} placed={placed} activeCount={feed?.total??null} revision={feed?.revision??null}/></>;}
