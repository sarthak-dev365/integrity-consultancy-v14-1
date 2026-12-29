import Image from 'next/image';
import { ShieldCheck, LockKeyhole } from 'lucide-react';
import InstallButton from '@/components/layout/install-button';
import { AuthForm } from '@/components/forms';

export const metadata = {
  title: 'Administrator sign in',
  robots: { index: false, follow: false },
};

export default function AdminLogin() {
  return (
    <main className="auth-page admin-login-page">
      <div className="auth-shell">
        <div className="auth-aside admin-login-aside">
          <div className="admin-logo">
            <Image
              src="/branding/ic-shield-modern.webp"
              alt="Integrity Consultancy"
              width={64}
              height={64}
              priority
            />
            <div><strong>Integrity</strong><small>Consultancy</small></div>
          </div>
          <ShieldCheck size={28} aria-hidden="true" />
          <h2>
            Recruitment workspace
          </h2>
          <p>
            Manage faculty profiles, vacancies and recruitment operations in one secure workspace.
          </p>
          <div className="auth-trust">
            <LockKeyhole size={18} /> Authorised personnel only
          </div>
        </div>
        <div className="auth-card">
          <h1>Administrator sign in</h1>
          <p>Enter your administrator credentials to continue.</p>
          <AuthForm mode="admin" />
          <InstallButton label="Install admin app"/>
        </div>
      </div>
    </main>
  );
}
