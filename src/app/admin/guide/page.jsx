import {requireAdmin} from '@/lib/admin-check.mjs';
import {DashboardShell} from '@/components/dashboard';
import ControlGuide from '@/components/studio/control-guide';
export const dynamic='force-dynamic';
export const metadata={title:'Control centre guide',robots:{index:false,follow:false}};
export default async function Guide(){const u=await requireAdmin();return <DashboardShell role="admin" user={u} active="guide"><ControlGuide/></DashboardShell>;}
