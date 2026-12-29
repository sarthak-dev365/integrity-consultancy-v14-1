import {requireAdmin} from '@/lib/admin-check.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import TalentLibrary from '@/components/talent-library';
import {listRecords} from '@/lib/records.mjs';
import {isLocal} from '@/lib/db.mjs';
export const dynamic='force-dynamic';
export default async function Page({searchParams}){
 const u=await requireAdmin(),sp=await searchParams,q=String(sp.q||'').slice(0,300),page=Math.max(1,Math.min(100000,Math.floor(Number(sp.page)||1)));
 const {rows,total}=await listRecords({kind:'resume',q,page,limit:25});
 return <DashboardShell user={u} role="admin" active="talent-library"><DashHeader title="Talent document centre" description="Private resume intake, search, linking and authorized document review."/><TalentLibrary rows={rows} total={total} page={page} q={q} local={isLocal()}/></DashboardShell>;
}
