import Link from 'next/link';
import { ArrowRight, Building2, FileCheck2, GraduationCap, Search, UsersRound } from 'lucide-react';

const audiences = [
  {
    title: 'For educators',
    description: 'Take the next step in your academic career with one structured, private profile.',
    icon: GraduationCap,
    points: [
      [FileCheck2, 'Create a profile and upload your resume'],
      [Search, 'Find roles by subject, experience and location'],
    ],
    href: '/register',
    button: 'Register as Faculty',
    style: 'educator',
  },
  {
    title: 'For educational institutions',
    description:
      'Make your hiring process more efficient with education-focused recruitment support.',
    icon: Building2,
    points: [
      [UsersRound, 'Share your faculty hiring requirements'],
      [Search, 'Connect with relevant subject specialists'],
    ],
    href: '/hire-faculty',
    button: 'Submit a Hiring Enquiry',
    style: 'institute',
  },
];

export default function Audiences() {
  return (
    <section className="section audience-section container" aria-labelledby="audience-heading">
      <div className="section-heading">
        <div>
          <h2 id="audience-heading">The right connection starts here.</h2>
          <p>
            Whether you are looking for a teaching opportunity or building an academic team, we help
            you get started.
          </p>
        </div>
      </div>
      <div className="audience-grid">
        {audiences.map(({ title, description, icon: Icon, points, href, button, style }) => (
          <article className={'audience-card ' + style} key={title}>
            <div className="audience-icon">
              <Icon size={30} />
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
            <ul>
              {points.map(([PointIcon, point]) => (
                <li key={point}>
                  <PointIcon size={19} aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            <Link href={href} className={'btn ' + (style === 'educator' ? 'navy' : 'orange')}>
              {button}
              <ArrowRight size={18} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
