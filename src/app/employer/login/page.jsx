import Link from 'next/link';
import {AuthForm} from '@/components/forms';
import {Logo} from '@/components/layout/logo';
export const metadata={title:'Institution sign in',robots:{index:false,follow:false},manifest:null};
import {getPublishedSite} from '@/lib/site-store.mjs';
export default async function EmployerLogin(){const {brand}=await getPublishedSite();return <main className="auth-page admin-login-page"><div className="auth-shell"><aside className="auth-aside admin-login-aside"><Logo brand={brand}/><h2>Your institution.<br/>Exceptional talent.</h2><p>Submit hiring requirements and follow progress in your private institution workspace.</p></aside><div className="auth-card"><h1>Institution sign in</h1><p>For approved employer contacts. Contact our team to arrange access.</p><AuthForm mode="employer"/><Link href="/hire-faculty">Submit a public hiring enquiry</Link></div></div></main>;}
