import {requireAdmin} from '@/lib/admin-check.mjs';
import {monitorSummary} from '@/lib/elite.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import {MonitorPanel} from '@/components/admin-elite';
export const dynamic='force-dynamic';
export default async function Monitor(){const u=await requireAdmin();const initial=await monitorSummary();return <DashboardShell user={u} role="admin" active="monitor"><DashHeader title="Performance & visibility" description="Understand real site activity and backend availability."/><MonitorPanel initial={initial}/></DashboardShell>;}
