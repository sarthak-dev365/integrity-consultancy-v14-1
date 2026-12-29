import {requireAdmin} from '@/lib/admin-check.mjs';
import {query} from '@/lib/db.mjs';
import {DashboardShell,DashHeader} from '@/components/dashboard';
import {EmployerAccounts} from '@/components/admin-elite';
export const dynamic='force-dynamic';
export default async function Employers(){const u=await requireAdmin(),accounts=(await query('SELECT id,name,email FROM "user" WHERE role=? LIMIT 100',['employer'])).map(r=>({...r}));return <DashboardShell user={u} role="admin" active="employers"><DashHeader title="Employer accounts" description="Provision approved institution contacts."/><EmployerAccounts accounts={accounts}/></DashboardShell>;}
