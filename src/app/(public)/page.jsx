import {liveJobRevision} from '@/lib/live-jobs.mjs';
import {jsonLD} from '@/lib/elite.mjs';
import {homeMetadata,identitySchema} from '@/lib/site-seo.mjs';
import Experience from '@/components/home/experience';
import {isLocal} from '@/lib/db.mjs';
import {publicJobs,publicRecords,placementSummary} from '@/lib/records.mjs';
import {getPublishedSite} from '@/lib/site-store.mjs';
export const dynamic='force-dynamic';
export async function generateMetadata(){return homeMetadata(await getPublishedSite({seo:true}));}
export default async function Home(){
 const site=await getPublishedSite(),compact=site.home.presentation==='compact';
 const enabled=key=>site.home.sections.some(s=>s.key===key&&s.enabled);
 // Load only what's displayed, with parallel reads and a bounded job payload.
 const needsJobs=enabled('live')||enabled('vacancies');
 const [result,partners,articles,stories,placed,feed]=await Promise.all([
  needsJobs?publicJobs({limit:compact?12:200,...(compact&&!enabled('vacancies')&&site.home.live.urgentOnly?{urgent:true}:{})}).catch(()=>null):{rows:[],total:0},
  !compact&&enabled('partners')?publicRecords('partner').catch(()=>[]):[],
  !compact&&enabled('insights')?publicRecords('blog').catch(()=>[]):[],
  enabled('success')?publicRecords('testimonial',compact?12:200).catch(()=>[]):[],
  !compact&&enabled('outcomes')&&site.home.outcomes.showStatistics?placementSummary().catch(()=>null):null,
  (enabled('live')||!compact)?liveJobRevision().catch(()=>null):null
 ]);
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(identitySchema(site))}}/><Experience site={site} jobs={result?.rows||[]} partners={partners} articles={articles} stories={stories} demo={isLocal()} unavailable={!result} placed={placed} activeCount={feed?.total??result?.total??null} revision={feed?.revision??null}/></>;
}
