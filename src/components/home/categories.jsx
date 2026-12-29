import Link from 'next/link';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { audienceCards } from '@/components/site';

export default function Categories() {
  return (
    <section className="section soft" aria-labelledby="categories-heading">
      <div className="container">
        <div className="section-heading">
          <div>
            <h2 id="categories-heading">Find the right teaching role.</h2>
            <p>Explore opportunities across the education sector.</p>
          </div>
          <Link className="text-link" href="/categories">
            All faculty categories <ArrowRight size={18} />
          </Link>
        </div>
        <div className="cards four">
          {audienceCards.map(({ name, desc, icon: Icon, query }) => (
            <Link
              key={name}
              href={'/jobs?q=' + encodeURIComponent(query)}
              className="category-card"
            >
              <div className="category-icon">
                <Icon size={27} />
              </div>
              <h3>{name}</h3>
              <p>{desc}</p>
              <span>
                Explore jobs <ArrowUpRight size={16} />
              </span>
            </Link>
          ))}
        </div>
        <div className="category-subjects">
          <strong>Explore by subject</strong>
          {['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Computer Science'].map(
            (subject) => (
              <Link href={'/jobs?subject=' + encodeURIComponent(subject)} key={subject}>
                {subject}
              </Link>
            ),
          )}
          <Link href="/subjects" className="all-subjects">
            All subjects <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
