import {requireAdmin} from '@/lib/admin-check.mjs';
import {listRecords} from '@/lib/records.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import {MatchPanel} from '@/components/admin-elite';
export const dynamic='force-dynamic';
export default async function Matching(){const u=await requireAdmin(),jobs=(await listRecords({kind:'job',limit:200})).rows.map(x=>({id:x.id,title:x.title}));return <DashboardShell user={u} role="admin" active="matching"><DashHeader title="Candidate intelligence" description="Explainable requirement-based matching"/><MatchPanel jobs={jobs}/></DashboardShell>;}
