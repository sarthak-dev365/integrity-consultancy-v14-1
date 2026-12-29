import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { JobCard, Empty } from '@/components/site';

export default function Vacancies({ jobs, unavailable }) {
  return (
    <section className="section container" aria-labelledby="vacancies-heading">
      <div className="section-heading">
        <div>
          <h2 id="vacancies-heading">Current vacancies</h2>
          <p>Browse active teaching and educational opportunities.</p>
        </div>
        <Link href="/jobs" className="btn outline sm">
          All vacancies <ArrowRight size={18} />
        </Link>
      </div>
      {jobs.length ? (
        <div className="cards three">
          {jobs.slice(0, 6).map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <Empty
          title={
            unavailable
              ? 'Job listings temporarily unavailable'
              : 'Your next opportunity could be just ahead'
          }
          description="Register your profile to be ready when relevant vacancies are published."
          url="/register"
          label="Register as faculty"
        />
      )}
    </section>
  );
}
