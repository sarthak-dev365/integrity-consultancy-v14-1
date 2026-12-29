import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, Search, MapPin, GraduationCap, ShieldCheck } from 'lucide-react';

export default function Hero({ content }) {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="kicker">
            <span className="dot" /> Education recruitment across India
          </p>
          <h1 id="hero-heading">
            {content?.title || (
              <>
                Great teachers.
                <br />
                Greater <em>opportunities.</em>
              </>
            )}
          </h1>
          <p className="hero-description">
            {content?.data?.description ||
              'Find your next teaching role or recruit exceptional faculty. Connecting talented educators with schools, coaching institutes and education organisations.'}
          </p>
          <div className="hero-buttons">
            <Link href="/jobs" className="btn orange">
              Explore Teaching Jobs <ArrowRight size={19} />
            </Link>
            <Link href="/hire-faculty" className="btn hero-outline">
              Hire Faculty <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="hero-note">
            <ShieldCheck size={19} /> Your profile and resume stay private.
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-image">
            <Image
              src="/images/education-team.webp"
              alt="Education professionals discussing recruitment opportunities"
              fill
              priority
              sizes="(max-width: 850px) 100vw, 48vw"
            />
          </div>
          <Link className="float-card" href="/register">
            <span className="float-icon">
              <GraduationCap size={25} />
            </span>
            <div>
              <strong>One profile. More opportunities.</strong>
              <span>Register with Integrity Consultancy</span>
            </div>
            <ArrowUpRight className="float-arrow" size={20} />
          </Link>
        </div>
      </div>
      <div className="container search-wrap">
        <form className="job-search" action="/jobs" role="search" aria-label="Search teaching jobs">
          <label>
            <Search size={23} aria-hidden="true" />
            <div>
              <span>Job or subject</span>
              <input name="q" placeholder="e.g. Physics, JEE, PGT" />
            </div>
          </label>
          <label>
            <MapPin size={23} aria-hidden="true" />
            <div>
              <span>Preferred location</span>
              <input name="location" placeholder="City or region" />
            </div>
          </label>
          <button className="btn navy" type="submit">
            Search jobs <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </section>
  );
}
