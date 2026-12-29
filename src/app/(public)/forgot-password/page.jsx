import { AuthForm } from '@/components/forms';
import Link from 'next/link';
import { ShieldCheck, GraduationCap } from 'lucide-react';
import { getPublishedSite } from '@/lib/site-store.mjs';
import { pageMetadata } from '@/lib/site-seo.mjs';
export async function generateMetadata(){return pageMetadata('forgot-password',true)}
export default async function Page() {
 const site=await getPublishedSite(),page=site.pages['forgot-password'];
  return (
    <section className="auth-page" style={{"--auth-image":'url("'+page.image+'")'}}>
      <div className="auth-shell">
        <div className="auth-aside">
          <GraduationCap size={45} />
          <h2>
            {site.brand.tagline}
          </h2>
          <p>{page.sideText||"Connect with the next opportunity in your education career."}</p>
          <div className="auth-trust">
            <ShieldCheck size={20} /> Private, secure access
          </div>
        </div>
        <div className="auth-card">
          <h1>{page.title}</h1>
          <p>{page.description}</p>
          <AuthForm mode="forgot" labels={page.fieldLabels} submitLabel={page.submitLabel} />
          <div className="auth-footer">
            <Link href="/login">Faculty login</Link>
            <span>·</span>
            <Link href="/register">Create an account</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
