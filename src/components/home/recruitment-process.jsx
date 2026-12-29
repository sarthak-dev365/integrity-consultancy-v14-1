import Link from 'next/link';
import { ArrowRight, FileText, Search, Handshake } from 'lucide-react';

const steps = [
  [
    FileText,
    'Create your profile',
    'Share your teaching experience, subject expertise and career preferences.',
  ],
  [
    Search,
    'Discover opportunities',
    'Explore active vacancies and apply directly for suitable roles.',
  ],
  [
    Handshake,
    'Connect with institutions',
    'Our recruitment team coordinates screening and interview updates.',
  ],
];

export default function RecruitmentProcess() {
  return (
    <section className="section process-section soft" aria-labelledby="process-heading">
      <div className="container">
        <div className="section-heading center">
          <div>
            <h2 id="process-heading">A simpler path to the right role.</h2>
            <p>From your first registration to interview and placement coordination.</p>
          </div>
        </div>
        <div className="steps">
          {steps.map(([Icon, title, description], index) => (
            <article className="step" key={title}>
              <div className="step-icon">
                <Icon size={28} />
              </div>
              <span className="step-counter">{index + 1}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
        <div className="process-link">
          <Link className="text-link" href="/process">
            View our recruitment process <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
