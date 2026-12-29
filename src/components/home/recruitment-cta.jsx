import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';

export default function RecruitmentCTA() {
  return (
    <section className="container cta-section" aria-labelledby="cta-heading">
      <div className="cta-band">
        <div>
          <h2 id="cta-heading">Let’s build a stronger academic team.</h2>
          <p>
            Share your faculty requirement with our recruitment team, or connect with our community
            to stay informed about opportunities.
          </p>
        </div>
        <div className="cta-actions">
          <Link href="/hire-faculty" className="btn orange">
            Hire Faculty <ArrowRight size={20} />
          </Link>
          <Link href="/whatsapp" className="btn hero-outline">
            <MessageCircle size={18} /> WhatsApp Community
          </Link>
        </div>
      </div>
    </section>
  );
}
