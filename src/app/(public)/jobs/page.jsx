import Link from 'next/link';
import LiveRefresh from '@/components/home/live-refresh';
import { ArrowRight, Search } from 'lucide-react';
import { PageIntro, JobCard, Empty } from '@/components/site';
import { publicJobs } from '@/lib/records.mjs';
import {vacancyCategories,vacancyTypes,jobOptions} from '@/lib/vacancy.mjs';
import { getCatalog } from '@/lib/catalog-runtime.mjs';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { jobListMetadata,breadcrumbs } from '@/lib/site-seo.mjs';
import { jsonLD } from '@/lib/elite.mjs';
export async function generateMetadata({searchParams}){return jobListMetadata(await getPublishedSite({seo:true}),await searchParams);}
export const dynamic = 'force-dynamic';
export default async function Jobs({ searchParams }) {
  const params = await searchParams;
  const site=await getPublishedSite(),p=site.pages.jobs;
  const { categories: categoryOptions, subjects } = await getCatalog();
  const page = Math.max(1, Math.floor(Number(params.page) || 1));
  let jobs = [],
    total = 0,
    error = false;
  try {
    const result = await publicJobs({
      q: params.q,
      location: params.location,
      category: params.category,
      subject: params.subject,
      employmentType:params.type, teachingMode:params.mode, candidateExperience:params.experience, qualification:params.qualification, salary:params.salary, featured:params.featured, urgent:params.urgent, sort:params.sort,
      page,
      limit: 12,
    });
    jobs = result.rows;
    total = result.total;
  } catch {
    error = true;
  }
  const pageURL = (p) =>
    '/jobs?' +
    new URLSearchParams({
      q: params.q || '',
      location: params.location || '',
      category: params.category || '',
      subject: params.subject || '',
      type:params.type||'',mode:params.mode||'',experience:params.experience||'',qualification:params.qualification||'',salary:params.salary||'',featured:params.featured||'',urgent:params.urgent||'',sort:params.sort||'',
      page: String(p),
    });
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbs(site,[[p.title,"/jobs"]]))}}/>
      <PageIntro
        title={p.title}
        eyebrow={p.eyebrow||"Find jobs"}
        description={p.description}
        image={p.image}
      />
      <section className="container section jobs-layout">
        <aside className="panel filter-panel">
          <h3>{p.sideHeading}</h3>
          <form action="/jobs" className="form-stack">
            <label>
              {p.fieldLabels.q}
              <input name="q" defaultValue={params.q || ''} placeholder={p.fieldLabels.qPlaceholder} />
            </label>
            <label>
              {p.fieldLabels.location}
              <input
                name="location"
                defaultValue={params.location || ''}
                placeholder={p.fieldLabels.locationPlaceholder}
              />
            </label>
            <label>
              {p.fieldLabels.category}
              <select name="category" defaultValue={params.category || ''}>
                <option value="">All categories</option>
                {jobOptions(categoryOptions,vacancyCategories).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              {p.fieldLabels.subject}
              <select name="subject" defaultValue={params.subject || ''}>
                <option value="">All subjects</option>
                {subjects.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>{p.fieldLabels.type}<select name="type" defaultValue={params.type||''}><option value="">Any employment type</option>{vacancyTypes.map(x=><option key={x}>{x}</option>)}</select></label>
            <label>{p.fieldLabels.mode}<select name="mode" defaultValue={params.mode||''}><option value="">Any teaching mode</option>{['Online','Offline','Hybrid'].map(x=><option key={x}>{x}</option>)}</select></label>
            <label>{p.fieldLabels.experience}<input name="experience" type="number" min={0} max={80} defaultValue={params.experience||''}/></label>
            <label>{p.fieldLabels.qualification}<input name="qualification" defaultValue={params.qualification||''}/></label>
            <label>{p.fieldLabels.salary}<input name="salary" placeholder="e.g. 8 LPA" defaultValue={params.salary||''}/></label>
            <label>{p.fieldLabels.sort}<select name="sort" defaultValue={params.sort||'newest'}><option value="newest">Newest first</option><option value="featured">Featured first</option><option value="oldest">Oldest first</option></select></label>
            <label className="check"><input type="checkbox" name="featured" value="true" defaultChecked={params.featured==='true'}/>{p.fieldLabels.featured}</label>
            <label className="check"><input type="checkbox" name="urgent" value="true" defaultChecked={params.urgent==='true'}/>{p.fieldLabels.urgent}</label>
            <button className="btn navy">
              <Search size={18} /> {p.fieldLabels.filter}
            </button>
            <Link className="text-link" href="/jobs">
              {p.fieldLabels.clear}
            </Link>
          </form>
        </aside>
        <div>
          <LiveRefresh/>
          <div className="list-heading">
            <h2>{p.heading}</h2>
            <span>
              {total} {total === 1 ? 'result' : 'results'}
            </span>
          </div>
          {jobs.length ? (
            <div className="cards two">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          ) : (
            <Empty
              title={error ? 'Listings temporarily unavailable' : 'No matching vacancies'}
              description={p.body}
              url="/register"
              label={p.ctaLabel}
            />
          )}
          <div className="pagination">
            {page > 1 && (
              <Link href={pageURL(page - 1)} className="btn outline sm">
                Previous
              </Link>
            )}
            {total > page * 12 && (
              <Link href={pageURL(page + 1)} className="btn outline sm">
                Next
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
