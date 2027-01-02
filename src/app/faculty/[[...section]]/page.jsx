import FacultyLive from '@/components/home/faculty-live';
import {liveJobRevision} from '@/lib/live-jobs.mjs';
import {isLocal} from '@/lib/db.mjs';
import { headers } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { currentUser } from '@/lib/auth.mjs';
import { profileFor, listRecords, publicJobs } from '@/lib/records.mjs';
import { getCatalog, fieldsWithCatalog } from '@/lib/catalog-runtime.mjs';
import { matchFaculty } from '@/lib/elite.mjs';
import { JobCard } from '@/components/site';
import DemoVideos from '@/components/demo-videos';
import FacultyFeedback from '@/components/faculty-feedback';
import ProfileWizard from '@/components/profile-wizard';
import {fastResumeEnabled} from '@/lib/fast-resume.mjs';
import { AccountForm, RecordForm, ResumeForm } from '@/components/forms';
import {
  DashboardShell,
  DashHeader,
  Stats,
  FacultyRecords,
  Status,
  facultyNav,
} from '@/components/dashboard';
import { ArrowRight, FileText, Download, Eye, CheckCircle2 } from 'lucide-react';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Faculty workspace', robots: { index: false, follow: false } };
export default async function Faculty({ params }) {
  const { section } = await params;
  const u = await currentUser(await headers());
  if (!u) redirect(section?.[0]==='feedback'?'/login?next=feedback':'/login');
  if (u.role === 'admin') redirect('/admin');
  if (u.role === 'employer') redirect('/employer');
  if (u.role !== 'faculty') redirect('/login');
  const active = section?.[0] || 'dashboard';
  if (!facultyNav.some((x) => x[0] === active) || section?.length > 1) notFound();
  const dashboard=active==='dashboard',profileNeeded=['dashboard','profile','availability','recommended','resume','demo-videos'].includes(active);
  const [catalog,profile,resumeResult,items,live]=await Promise.all([
    ['dashboard','profile','availability'].includes(active)?getCatalog():Promise.resolve(null),
    profileNeeded?profileFor(u.id):Promise.resolve(null),
    ['dashboard','resume'].includes(active)?listRecords({kind:'resume',owner:u.id,limit:1,withTotal:false}):Promise.resolve({rows:[]}),
    Promise.all(['application','saved','interview','offer','placement'].map((kind,i)=>{
      const needed=(dashboard&&i<3)||(active==='applications'&&i===0)||(active==='saved'&&i===1)||(active==='interviews'&&i>=2);
      return needed?listRecords({kind,owner:u.id,limit:dashboard?(i===0?5:1):100,withTotal:dashboard}):Promise.resolve({rows:[],total:0});
    })),
    dashboard||active==='live-jobs'?Promise.all([liveJobRevision(),publicJobs({limit:active==='live-jobs'?24:6})]):Promise.resolve(null),
  ]);
  const fields=catalog?fieldsWithCatalog(catalog):null,resume=resumeResult.rows[0];
  let body;
  if(active==='live-jobs')body=<><DashHeader title="Live teaching vacancies" description="New and updated published opportunities refresh automatically."/><FacultyLive jobs={live[1].rows} total={live[1].total} revision={live[0].revision} expanded/></>;
  if (active === 'dashboard') {
    const completion = profile
      ? Math.round(
          ((fields.profile.filter((f) => {
            const v = profile.data[f.name];
            return Array.isArray(v) ? v.length > 0 : !!v;
          }).length +
            (resume ? 1 : 0)) /
            (fields.profile.length + 1)) *
            100,
        )
      : 0;
    body = (
      <>
        <DashHeader
          title={'Welcome, ' + u.name.split(' ')[0]}
          description="Manage your profile, resume and recruitment journey."
        />
        <Stats
          items={[
            { label: 'Profile completion', value: completion + '%', icon: 'UserRound' },
            { label: 'Applications', value: items[0].total, icon: 'ClipboardList' },
            { label: 'Saved jobs', value: items[1].total, icon: 'Bookmark' },
            { label: 'Interviews', value: items[2].total, icon: 'CalendarDays' },
          ]}
        />
        <div className="panel profile-banner">
          <div>
            <span className="eyebrow">Your faculty profile</span>
            <h2>{profile ? profile.id : 'Complete your profile'}</h2>
            <p>
              {profile
                ? 'Keep your expertise and availability current.'
                : 'Add your professional information to become discoverable by authorised recruiters.'}
            </p>
          </div>
          <Link href="/faculty/profile" className="btn orange">
            {profile ? 'Edit profile' : 'Complete profile'} <ArrowRight size={18} />
          </Link>
        </div>
        <FacultyLive jobs={live[1].rows} total={live[1].total} revision={live[0].revision}/>
        <h2 className="dash-subheading">Recent applications</h2>
        <FacultyRecords rows={items[0].rows.slice(0, 5)} type="application" />
      </>
    );
  }
  if (active === 'profile' || active === 'availability')
    body = (
      <>
        <DashHeader
          title={active === 'availability' ? 'Manage availability' : 'My faculty profile'}
          description={
            profile
              ? 'Faculty ID: ' + profile.id
              : 'Complete your professional details to start applying.'
          }
        />
        <div className="panel">
          {!profile&&active==='profile'?<ProfileWizard fields={fields.profile} initial={{name:u.name}}/>:<RecordForm fields={fields.profile} initial={profile?.data} operation="profile" label="Save profile" consent={!profile}/>}
        </div>
      </>
    );
  if(active==='demo-videos')body=<><DashHeader title="Demo lecture videos" description="Share your teaching skills privately with authorised recruiters."/><DemoVideos rows={(await listRecords({kind:'demo-video',owner:u.id,limit:3})).rows} local={isLocal()} canUpload={!!profile}/></>;
  if (active === 'resume')
    body = (
      <>
        <DashHeader
          title="My resume"
          description="Upload your latest professional CV. Your file is private."
        />
        <div className="cards two">
          <div className="panel">
            <h2>{resume ? 'Replace resume' : 'Upload resume'}</h2>
            {profile ? (
              <ResumeForm local={isLocal()} fast={fastResumeEnabled()}/>
            ) : (
              <p>
                <Link href="/faculty/profile" className="text-link">
                  Complete your profile first <ArrowRight size={16} />
                </Link>
              </p>
            )}
          </div>
          <div className="panel">
            <h2>Current document</h2>
            {resume ? (
              <>
                <p className="value-row">
                  <FileText size={24} />
                  {resume.data.filename}
                </p>
                <p>
                  {Math.ceil(resume.data.size / 1024)} KB · <Status value={resume.status} />
                </p>
                {resume.data.scanStatus==='not-scanned'&&<p role="status">Not malware scanned. Scan on your device before opening.</p>}
                <div className="button-row">
                  <a className="btn navy sm" href={'/api/resume/' + resume.id}>
                    <Download size={16} /> Download
                  </a>
                  {resume.data.ext === 'pdf' && resume.data.scanStatus!=='not-scanned' && (
                    <a
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn outline sm"
                      href={'/api/resume/' + resume.id + '?preview=1'}
                    >
                      <Eye size={16} /> Preview
                    </a>
                  )}
                </div>
              </>
            ) : (
              <p>No resume uploaded.</p>
            )}
          </div>
        </div>
      </>
    );
  if(active==='recommended'){
    const ranked=profile?(await publicJobs({category:profile.data.category,limit:200})).rows.map(job=>({job,...matchFaculty(job,profile)})).filter(r=>r.eligible).sort((a,b)=>b.score-a.score).slice(0,12):[];
    body=<><DashHeader title="Recommended opportunities" description="Suggestions based on your category, teaching subjects and experience. Review each vacancy independently."/>{ranked.length?<div className="cards three">{ranked.map(r=><div key={r.job.id}><p className="muted small">Profile match: {r.score}/100</p><JobCard job={r.job}/></div>)}</div>:<section className="panel"><h2>{profile?'No matching published vacancies yet':'Complete your profile'}</h2><p>Keep your profile up to date and browse all current jobs.</p><Link className="btn navy" href={profile?'/jobs':'/faculty/profile'}>{profile?'Browse all jobs':'Complete profile'}</Link></section>}</>;
  }
  if (active === 'saved' || active === 'applications')
    body = (
      <>
        <DashHeader
          title={active === 'saved' ? 'Saved opportunities' : 'My applications'}
          description="Track your job discovery and application activity."
        />
        <FacultyRecords
          rows={items[active === 'saved' ? 1 : 0].rows}
          type={active === 'saved' ? 'saved' : 'application'}
        />
      </>
    );
  if (active === 'interviews')
    body = (
      <>
        <DashHeader
          title="Interviews, offers & placements"
          description="Your recruitment updates in one workspace."
        />
        <h2 className="dash-subheading">Interviews</h2>
        <FacultyRecords rows={items[2].rows} type="interview" />
        <h2 className="dash-subheading">Offers</h2>
        <FacultyRecords rows={items[3].rows.filter((r) => r.status !== 'draft')} type="offer" />
        <h2 className="dash-subheading">Placements</h2>
        <FacultyRecords rows={items[4].rows} type="placement" />
      </>
    );
  if(active==='feedback')body=<><DashHeader title="Share your experience" description="Share genuine feedback about your interview, selection or recruitment experience."/><FacultyFeedback rows={(await listRecords({kind:'testimonial',owner:u.id,limit:20})).rows}/></>;
  if (active === 'account')
    body = (
      <>
        <DashHeader title="Account settings" description={u.email} />
        <div className="panel account-panel">
          <AccountForm isFaculty />
        </div>
      </>
    );
  return (
    <DashboardShell role="faculty" user={u} active={active}>
      {body}
    </DashboardShell>
  );
}
