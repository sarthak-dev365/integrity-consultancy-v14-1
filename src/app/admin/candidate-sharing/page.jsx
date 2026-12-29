import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import Link from 'next/link';
import {currentUser} from '@/lib/auth.mjs';
import {listRecords} from '@/lib/records.mjs';
import {getCatalog,fieldsWithCatalog} from '@/lib/catalog-runtime.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import Workbench from '@/components/admin-workbench';
export const dynamic='force-dynamic';
export const metadata={title:'Candidate sharing',robots:{index:false,follow:false}};
export default async function Page({searchParams}){
 const u=await currentUser(await headers());if(u?.role!=='admin')redirect('/admin/login');
 const sp=await searchParams,q=typeof sp.q==='string'?sp.q:'',status=typeof sp.status==='string'?sp.status:'',page=Math.max(1,Math.floor(Number(sp.page)||1)),catalog=await getCatalog();
 const {rows,total}=await listRecords({kind:'candidate-share',q,status,page,limit:20});
 return <DashboardShell role="admin" user={u} active="candidate-sharing"><DashHeader title="Candidate sharing" description="Review authorised summaries, institution interview requests and revocation."/><section className="panel"><p>To share a candidate, shortlist their application and confirm recorded consent in Job applications. Only approved employer accounts can review the summary.</p><Link className="btn navy" href="/admin/applications">Open applications</Link></section><Workbench kind="candidate-share" rows={rows} total={total} page={page} q={q} status={status} base="/admin/candidate-sharing" catalog={catalog} fieldDefs={fieldsWithCatalog(catalog)}/></DashboardShell>;
}
