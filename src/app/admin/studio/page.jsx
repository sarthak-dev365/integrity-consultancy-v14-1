import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth.mjs';
import { studioState } from '@/lib/site-store.mjs';
import { DashboardShell } from '@/components/dashboard';
import WebsiteStudio from '@/components/studio/website-studio';
export const dynamic='force-dynamic';
export const metadata={title:'Website Studio',robots:{index:false,follow:false}};
export default async function Studio({searchParams}){const user=await currentUser(await headers());if(!user)redirect('/admin/login');if(user.role!=='admin')redirect(user.role==='employer'?'/employer':'/faculty');return <DashboardShell user={user} role="admin" active="studio"><WebsiteStudio initial={await studioState()} selection={await searchParams}/></DashboardShell>;}
