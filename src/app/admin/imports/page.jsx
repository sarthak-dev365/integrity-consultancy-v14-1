import {requireAdmin} from '@/lib/admin-check.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import {ImportPanel} from '@/components/admin-elite';
import {isLocal} from '@/lib/db.mjs';
export const dynamic='force-dynamic';
export default async function Imports(){const u=await requireAdmin();return <DashboardShell user={u} role="admin" active="imports"><DashHeader title="Data import centre" description="Controlled bulk ingestion for existing candidate data."/><ImportPanel local={isLocal()}/></DashboardShell>;}
