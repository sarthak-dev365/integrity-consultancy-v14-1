import {subjectsForJob,categoriesForJob,modesForJob} from '@/lib/vacancy.mjs';
import Link from 'next/link';
import {jobLocation,jobCompensation,jobBenefits,jobJoining} from '@/lib/job-presentation.mjs';
import {
  ArrowRight,
  BriefcaseBusiness,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Clock,
  ChevronRight,
  Building2,
  Users,
  BookOpen,
} from 'lucide-react';

export { Logo } from './layout/logo';
export { Header } from './layout/header';
export { Footer } from './layout/footer';

export function PageIntro({ eyebrow, title, description, children }) {
  return (
    <section className="page-intro compact-intro">
      <div className="container">
        <div className="breadcrumb">
          <Link href="/">Home</Link>
          <ChevronRight size={14} />
          <span aria-current="page">{eyebrow || title}</span>
        </div>
        <h1>{title}</h1>
        <p>{description}</p>
        {children}
      </div>
    </section>
  );
}
export function Empty({
  title = 'No records yet',
  description = 'Records will appear here when available.',
  url,
  label,
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <BriefcaseBusiness />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {url && (
        <Link className="btn navy" href={url}>
          {label}
          <ArrowRight size={17} />
        </Link>
      )}
    </div>
  );
}
export function JobCard({ job }) {
  const d = job.data;
  return (
    <article className="job-card">
      <div className="job-card-top">
        <div className="jobicon">
          <GraduationCap size={25} />
        </div>
        <div>
          {d.featured && <span className="pill">Featured</span>}{' '}
          {d.urgent && <span className="pill urgent">Urgent</span>}
        </div>
      </div>
      <p className="muted small">{categoriesForJob(d).join(' · ')}</p>
      {subjectsForJob(d).length>0&&<p className="small">{subjectsForJob(d).join(', ')}</p>}
      <h3>
        <Link href={'/jobs/' + job.id}>{job.title}</Link>
      </h3>
      <p>{d.confidential ? 'Confidential hiring' : d.institution || 'Education institution'}</p>
      <div className="job-meta">
        <span>
          <MapPin size={16} /> {jobLocation(d)}
        </span>
        <span>
          <Clock size={16} /> {d.type || 'Teaching role'}
        </span>
      </div>
      <div className="job-meta">{modesForJob(d).length>0&&<span>{modesForJob(d).join(' · ')}</span>}{d.experiencePolicy==='Any'?<span>Any experience</span>:d.experience!==''&&d.experience!=null&&<span>{d.experience}+ years</span>}{d.positions&&<span>{d.positions} openings</span>}</div>{d.salary && <p className="salary">{jobCompensation(d)}</p>}{jobJoining(d)&&<p className="small job-joining">Joining: {jobJoining(d)}</p>}<p className="small job-benefits">{jobBenefits(d)}</p>
      <Link className="text-link" href={'/jobs/' + job.id}>
        View opportunity <ArrowRight size={16} />
      </Link>
    </article>
  );
}
export const audienceCards = [
  {
    name: 'JEE & NEET Faculty',
    desc: 'Subject specialists for competitive exam preparation',
    icon: GraduationCap,
    query: 'JEE',
  },
  {
    name: 'School Education',
    desc: 'PRT, TGT, PGT and foundation educators',
    icon: BookOpen,
    query: 'School',
  },
  {
    name: 'Higher Education',
    desc: 'Lecturers and specialised academic professionals',
    icon: Building2,
    query: 'Higher',
  },
  {
    name: 'Academic Leadership',
    desc: 'School leaders, coordinators and academic managers',
    icon: Users,
    query: 'Leadership',
  },
];
export function TrustStrip() {
  return (
    <div className="trust-strip">
      <div className="container trust-inner">
        <span>
          <ShieldCheck /> Private resume handling
        </span>
        <span>
          <MapPin /> Pan-India reach
        </span>
        <span>
          <GraduationCap /> Education-focused hiring
        </span>
        <span>
          <BriefcaseBusiness /> Dedicated recruitment support
        </span>
      </div>
    </div>
  );
}
