import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import Link from 'next/link';
import {currentUser} from '@/lib/auth.mjs';
import {listRecords} from '@/lib/records.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import DemoVideos from '@/components/demo-videos';
export const dynamic='force-dynamic';
export const metadata={title:'Demo lecture library',robots:{index:false,follow:false}};
export default async function Page({searchParams}){
 const u=await currentUser(await headers());if(u?.role!=='admin')redirect('/admin/login');
 const sp=await searchParams,q=typeof sp.q==='string'?sp.q:'',page=Math.max(1,Math.floor(Number(sp.page)||1)),{rows,total}=await listRecords({kind:'demo-video',q,page,limit:25});
 return <DashboardShell role="admin" user={u} active="demo-videos"><DashHeader title="Demo lecture library" description="Faculty teaching demonstrations, searchable by title, file or registration reference."/><section className="panel"><form className="resume-tools"><label>Search videos<input name="q" defaultValue={q} placeholder="Subject or lecture title"/></label><button className="btn navy">Search</button></form><p>{total} recordings</p></section><DemoVideos admin rows={rows}/><div className="button-row">{page>1&&<Link className="btn outline" href={'?q='+encodeURIComponent(q)+'&page='+(page-1)}>Previous</Link>}{page*25<total&&<Link className="btn outline" href={'?q='+encodeURIComponent(q)+'&page='+(page+1)}>Next</Link>}</div></DashboardShell>;
}
