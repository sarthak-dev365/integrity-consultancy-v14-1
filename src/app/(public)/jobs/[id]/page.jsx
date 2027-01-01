import {jobStructuredData,jsonLD} from '@/lib/elite.mjs';
import {getPublishedSite} from '@/lib/site-store.mjs';
import {baseURL,detailMetadata,breadcrumbs} from '@/lib/site-seo.mjs';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {subjectsForJob,categoriesForJob,selectionSummary,vacancyShareText,modesForJob,contactForJob} from '@/lib/vacancy.mjs';
import {jobLocation,jobCompensation,jobBenefits} from '@/lib/job-presentation.mjs';
import { PageIntro,JobCard } from '@/components/site';
import { getRecord, jobOpen,publicJobs } from '@/lib/records.mjs';
import { ActionButtons } from '@/components/forms';
import { headers } from 'next/headers';
import { waShare } from '@/lib/security.mjs';
import { currentUser } from '@/lib/auth.mjs';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}){const {id}=await params,r=await getRecord(id);return detailMetadata(await getPublishedSite({seo:true}),r,'job');}
export default async function Job({ params }) {
  const { id } = await params;
  const job = await getRecord(id);
  if (!jobOpen(job)) notFound();
  const d = job.data;
  const site=await getPublishedSite();
  const related=(await publicJobs({category:categoriesForJob(d)[0],subject:subjectsForJob(d)[0],limit:4})).rows.filter(r=>r.id!==id).slice(0,3);
  const schema=jobStructuredData(job,baseURL());
  let user = null;
  try {
    user = await currentUser(await headers());
  } catch {}
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbs(site,[[site.pages.jobs.title,"/jobs"],[job.title,"/jobs/"+id]]))}}/>
      {schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(schema)}}/>}
      <PageIntro
        title={job.title}
        eyebrow={categoriesForJob(d).join(" · ")}
        description={[jobLocation(d), d.type, d.confidential ? 'Confidential hiring' : d.institution]
          .filter(Boolean)
          .join(' · ')}
      />
      <section className="section container jobs-layout detail">
        <div className="panel">
          <h2>About the opportunity</h2>
          <div className="prose-copy">
            {d.description || 'Contact our recruitment team for details.'}
          </div>
          <h3>Requirements</h3>
          <dl className="details-list">
            <dt>Subjects</dt>
            <dd>{subjectsForJob(d).join(', ')}</dd>
            {d.qualification&&<><dt>Qualification</dt><dd>{d.qualification}</dd></>}{d.positions&&<><dt>Positions</dt><dd>{d.positions}</dd></>}{modesForJob(d).length>0&&<><dt>Teaching / work mode</dt><dd>{modesForJob(d).join(", ")}</dd></>}{(d.joining||d.joiningWindow)&&<><dt>Expected joining</dt><dd>{[d.joiningWindow,d.joining].filter(Boolean).join(' · ')}</dd></>}<dt>Experience</dt>
            <dd>{d.experiencePolicy==='Any'?'Any':d.experience!==''&&d.experience!=null?d.experience+' years':'Not specified'}</dd>
            {d.eligibility&&<><dt>Eligibility</dt><dd>{d.eligibility}</dd></>}{selectionSummary(d)&&<><dt>Selection process</dt><dd>{selectionSummary(d)}</dd></>}
            <dt>Compensation</dt>
            <dd>{jobCompensation(d)}</dd>
            <dt>Benefits</dt><dd>{jobBenefits(d)}</dd><dt>Application closes</dt>
            <dd>{d.expiry || 'Until filled'}</dd>
          </dl>
          {d.responsibilities&&<><h3>Responsibilities</h3><div className="prose-copy">{d.responsibilities}</div></>}
          {Array.isArray(d.selectionRounds)&&d.selectionRounds.some(r=>r.note)&&<><h3>Selection round details</h3><ol>{d.selectionRounds.map((r,i)=><li key={i}>{r.kind==='Other'?r.name:r.kind} — {r.mode}{r.note?' · '+r.note:''}</li>)}</ol></>}
        </div>
        <aside className="panel">
          <h3>Interested in this role?</h3>
          <p>Complete your profile and upload your resume to apply.</p>
          {user?.role === 'faculty' ? (
            <ActionButtons id={id} />
          ) : (
            <>
              <Link href="/login" className="btn orange full">
                Sign in to apply
              </Link>
              <Link href="/register" className="btn outline full">
                Create faculty account
              </Link>
            </>
          )}
          {contactForJob(d)&&<a className="btn outline full" href={'https://wa.me/91'+contactForJob(d)+'?text='+encodeURIComponent('Hello, I would like to apply for '+job.title)} target="_blank" rel="noopener noreferrer">Send CV on WhatsApp</a>}
          <a
            className="btn outline full"
            style={{ marginTop: 12 }}
            target="_blank"
            rel="noopener noreferrer"
            href={waShare(vacancyShareText(job,baseURL().origin))}
          >
            Share on WhatsApp
          </a>
        </aside>
      </section>
      {related.length>0&&<section className="container section"><h2>Similar opportunities</h2><div className="cards three">{related.map(r=><JobCard key={r.id} job={r}/>)}</div></section>}
    </>
  );
}
