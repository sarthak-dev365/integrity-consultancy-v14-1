import {liveJobRevision} from '@/lib/live-jobs.mjs';
import { headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { Download, HardDrive, Search, FileText, BriefcaseBusiness, Users, Palette } from 'lucide-react';
import { getCatalog, fieldsWithCatalog } from '@/lib/catalog-runtime.mjs';
import { currentUser } from '@/lib/auth.mjs';
import { modules, categoryOptions, subjects, locations, fields } from '@/lib/catalog.mjs';
import { listRecords, countKinds, adminProfileDetails, adminProfileTitles } from '@/lib/records.mjs';
import { query } from '@/lib/db.mjs';
import { DashboardShell, DashHeader, Stats, Status } from '@/components/dashboard';
import Workbench from '@/components/admin-workbench';
import { AccountForm } from '@/components/forms';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Recruitment admin', robots: { index: false, follow: false } };
export default async function Admin({ params, searchParams }) {
  const u = await currentUser(await headers());
  if (!u) redirect('/admin/login');
  if (u.role !== 'admin') redirect(u.role==='employer'?'/employer':'/faculty');
  const { section } = await params;
  const active = section?.[0] || 'overview';
  const m = modules.find((x) => x.slug === active);
  if (!m || section?.length > 1) notFound();
  const sp = await searchParams;
  const page = Math.max(1, Math.floor(Number(sp.page) || 1));
  const base = '/admin/' + active;
  let body;
  if (active === 'overview' || active === 'recruitment-analytics') {
    const [counts,revision,recentJobs,recentHiring]=await Promise.all([countKinds(),liveJobRevision(),listRecords({kind:"job",limit:5}),listRecords({kind:"hiring",status:"new",limit:5})]);
    const count = (k) =>
      counts.filter((r) => r.kind === k).reduce((n, r) => n + Number(r.count), 0);
    const jobs=revision.total;
    const countStatus=(kind,status)=>Number(counts.find(r=>r.kind===kind&&r.status===status)?.count||0);
    const attention=[['New applications','/admin/applications?status=submitted',countStatus('application','submitted')],['Hiring enquiries','/admin/hiring-enquiries?status=new',countStatus('hiring','new')],['Scheduled interviews','/admin/interviews?status=scheduled',countStatus('interview','scheduled')],['Faculty feedback','/admin/testimonials?status=draft',countStatus('testimonial','draft')],['Draft vacancies','/admin/jobs?status=draft',countStatus('job','draft')]];
    body = (
      <>
        <DashHeader title={m.label} description="Live recruitment records and workflow status." />
        <section className="ic13-admin-command master-command"><div><h2>Recruitment operations</h2><p>Review enquiries, publish vacancies and manage your hiring pipeline.</p></div><div className="button-row"><Link className="btn orange" href="/admin/jobs">Manage vacancies</Link><Link className="btn outline" href="/admin/guide">Control centre guide</Link><Link className="btn outline" href="/admin/studio">Website Studio</Link></div></section>
        <Stats
          items={[
            { label: 'Faculty profiles', value: count('profile'), icon: 'Users' },
            { label: 'Active public jobs', value: jobs, icon: 'BriefcaseBusiness' },
            { label: 'Applications', value: count('application'), icon: 'ClipboardList' },
            { label: 'Hiring enquiries', value: count('hiring'), icon: 'Inbox' },
            { label: 'Consultation requests', value: count('consultation'), icon: 'CalendarDays' },
          ]}
        />
        <section className="panel master-attention"><div className="ic13-workspace-heading"><h2>Work requiring attention</h2></div><div className="master-attention-list">{attention.map(([label,url,value])=><Link prefetch={false} href={url} key={url}><span>{label}</span><strong>{value}</strong></Link>)}</div></section>
        <div className="cards two ic13-admin-workqueue">
          <section className="panel"><div className="ic13-workspace-heading"><h2>New hiring enquiries</h2><Link href="/admin/hiring-enquiries?status=new" className="text-link">View queue ({recentHiring.total}) →</Link></div>{recentHiring.rows.length?recentHiring.rows.map(r=><Link key={r.id} className="ic13-queue-row" href={'/admin/hiring-enquiries?q='+r.id}><strong>{r.title}</strong><span>{r.data.subject||r.data.category} · {r.data.location||'Location to verify'}</span></Link>):<p>No new enquiries.</p>}</section>
          <section className="panel"><div className="ic13-workspace-heading"><h2>Recent vacancies</h2><Link className="text-link" href="/admin/jobs">Open manager →</Link></div>{recentJobs.rows.length?recentJobs.rows.map(r=><Link key={r.id} className="ic13-queue-row" href={'/admin/jobs?q='+r.id}><strong>{r.title}</strong><Status value={r.status}/></Link>):<p>No vacancy records yet. Add a draft to get started.</p>}</section>
        </div>
        <div className="cards two">
          <section className="panel">
            <h2>Recruitment pipeline</h2>
            {counts.filter((r) => r.kind === 'application').length ? (
              counts
                .filter((r) => r.kind === 'application')
                .map((r) => (
                  <div key={r.status} className="pipeline-row">
                    <span>{r.status.replaceAll('-', ' ')}</span>
                    <div className="bar">
                      <i
                        style={{
                          width: Math.max(5, (Number(r.count) / count('application')) * 100) + '%',
                        }}
                      />
                    </div>
                    <strong>{String(r.count)}</strong>
                  </div>
                ))
            ) : (
              <p>No applications submitted yet.</p>
            )}
            <Link className="text-link" href="/admin/applications">
              Manage applications
            </Link>
          </section>
          <section className="panel">
            <h2>Quick actions</h2>
            <div className="quick-actions">
              {[
                ['/admin/studio', 'Edit public website', Palette],
                ['/admin/jobs', 'Publish a vacancy', BriefcaseBusiness],
                ['/admin/faculty-search', 'Find faculty', Search],
                ['/admin/talent-library', 'Talent document centre', FileText],
                ['/admin/hiring-enquiries', 'Hiring enquiries', Users],
                ['/admin/consultations', 'Manage consultation requests', Users],
                ['/admin/demo-videos', 'Review demo lectures', FileText],
              ].map(([url, label, Icon]) => (
                <Link href={url} key={url}>
                  <Icon size={21} />
                  {label}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </>
    );
  } else if (active === 'content') {
    body=<><DashHeader title="Website content" description="Manage the live public site using the visual Website Studio."/><section className="panel"><h2>Design and publish your website</h2><p>Homepage sections, navigation, page copy, media, colors, animations, SEO and PWA settings now use Website Studio. Changes are saved as drafts until published.</p><Link href="/admin/studio" className="btn navy"><Palette size={17}/> Open Website Studio</Link></section></>;
  } else if (active === 'reports')
    body = (
      <>
        <DashHeader
          title={m.label}
          description="Download authorised, formula-safe CSV reports (up to 10,000 records per export)."
        />
        <div className="cards three">
          {modules
            .filter((x) => x.kind && x.kind !== 'resume')
            .filter((x, i, a) => a.findIndex((y) => y.kind === x.kind) === i)
            .map((x) => (
              <div className="panel report" key={x.kind}>
                <h3>{x.label}</h3>
                <a className="btn outline sm" href={'/api/export?kind=' + x.kind}>
                  <Download size={16} /> Export CSV
                </a>
              </div>
            ))}
        </div>
      </>
    );
  else if (active === 'activity-logs') {
    const rows = await query('SELECT * FROM ic_audit ORDER BY created_at DESC LIMIT 200');
    body = (
      <>
        <DashHeader
          title={m.label}
          description="Recent authenticated recruitment operations (latest 200)."
        />
        <div className="panel table-scroll">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor ID</th>
                <th>Target</th>
                <th>Time (UTC)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.action}</td>
                  <td>{r.actor}</td>
                  <td>{r.target}</td>
                  <td>{r.created_at.slice(0, 19).replace('T', ' ')}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan="4">No events yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  } else if (active === 'account')
    body = (
      <>
        <DashHeader title={m.label} description={u.email} />
        <div className="panel account-panel">
          <AccountForm />
        </div>
      </>
    );
  else if (active === 'storage') {
    const { rows, total } = await listRecords({ kind: 'resume', limit: 200 });
    body = (
      <>
        <DashHeader
          title={m.label}
          description="Private document inventory; provider quota and malware scanning require live configuration."
        />
        <Stats
          items={[
            { label: 'Resume records', value: total, icon: 'FileText' },
            {
              label: 'Tracked bytes (first 200)',
              value:
                Math.ceil(rows.reduce((n, r) => n + Number(r.data.size || 0), 0) / 1024) + ' KB',
              icon: 'HardDrive',
            },
          ]}
        />
        <div className="panel">
          <h2>Document storage provider</h2>
          <p>{process.env.STORAGE_PROVIDER || 'Not configured'}</p>
          <Link href="/admin/resumes" className="btn navy">
            Manage resumes
          </Link>
        </div>
      </>
    );
  } else {
    const deleted = active === 'recycle-bin';
    const status = active === 'shortlisting' ? sp.status || 'shortlisted' : sp.status;
    const [{rows,total}, catalog, matchResult] = await Promise.all([listRecords({
      kind: m.kind || undefined,
      q: sp.q,
      status: status || undefined,
      category: sp.category,
      subject: sp.subject,
      location: sp.location,
      minExperience: sp.minExperience,
      qualification:sp.qualification,availability:sp.availability,salary:sp.salary,teachingMode:sp.teachingMode,employmentType:sp.employmentType,
      deleted,
      limit: 20,
      page,
    }),
      (fields[m.kind]||[]).some(f=>["category","subject","subjects"].includes(f.name))||m.kind==="hiring"?getCatalog():Promise.resolve({categories:categoryOptions,subjects,locations}),
      active==="faculty-search"?listRecords({kind:"job",status:"published",limit:12,withTotal:false}):Promise.resolve({rows:[]})
    ]);
    const fieldDefs=fieldsWithCatalog(catalog),matchJobs=matchResult.rows;
    const {notesById,resumeById}=m.kind==='profile'?await adminProfileDetails(rows.map(r=>r.id)):{notesById:{},resumeById:{}};
    if(m.kind==='resume'){
      const titles=await adminProfileTitles(rows.map(r=>r.related_id));
      for(const r of rows)r.displayFaculty=Object.hasOwn(titles,r.related_id)?titles[r.related_id]:r.related_id;
    }
    body = (
      <>
        <DashHeader
          title={m.label}
          description={
            deleted
              ? 'Restore deleted records. Permanent purging is intentionally disabled pending retention approval.'
              : active === 'backups'
                ? 'Record independent backup and restore verification. Actual exports run via the operator runbook.'
                : active === 'faculty-search'
                  ? 'Search by faculty name, ID, subject, category, experience or preferred location.'
                  : 'Review records, update statuses and manage recruitment activity.'
          }
        />{' '}
        {active === 'faculty-search' && matchJobs.length > 0 && (
          <div className="panel" style={{ marginBottom: 16 }}>
            <h3>Match faculty to a vacancy</h3>
            <p>
              Rule-based filters using category, subject, preferred location and minimum experience.
              No AI scoring.
            </p>
            <div className="button-row">
              {matchJobs.slice(0, 12).map((j) => (
                <Link
                  key={j.id}
                  className="btn outline sm"
                  href={
                    base +
                    '?' +
                    new URLSearchParams({
                      category: Array.isArray(j.data.category)?j.data.category.join(', '):j.data.category || '',
                      subject: Array.isArray(j.data.subject)?j.data.subject.join(', '):j.data.subject || '',
                      location: j.data.location || '',
                      minExperience: j.data.experience || '',
                    })
                  }
                >
                  {j.title}
                </Link>
              ))}
            </div>
          </div>
        )}
        <Workbench
          kind={m.kind}
          rows={rows}
          total={total}
          page={page}
          q={sp.q}
          status={status}
          base={base}
          deleted={deleted}
          notesById={notesById}
          resumeById={resumeById}
          category={sp.category}
          subject={sp.subject}
          location={sp.location}
          minExperience={sp.minExperience}
          qualification={sp.qualification} availability={sp.availability} salary={sp.salary} teachingMode={sp.teachingMode} employmentType={sp.employmentType}
          catalog={catalog}
          fieldDefs={fieldDefs}
          siteUrl={process.env.IC_MODE==='production'?'https://www.integrityconsultancy.in':process.env.APP_URL||'http://localhost:3000'}
        />
      </>
    );
  }
  return (
    <DashboardShell role="admin" user={u} active={active}>
      {body}
    </DashboardShell>
  );
}
