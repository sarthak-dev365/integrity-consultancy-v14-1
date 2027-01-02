import Link from 'next/link';
import PortalShell from '@/components/layout/portal-shell';
import { modules } from '@/lib/catalog.mjs';
import {ConsentButton} from './candidate-sharing';
import { Activity, Bookmark, BriefcaseBusiness, CalendarDays, ChartNoAxesColumn, CheckCircle2, ClipboardList, FileText, HardDrive, Inbox, UserRound, Users } from 'lucide-react';
import { getPublishedSite } from '@/lib/site-store.mjs';
const Icons={Activity,Bookmark,BriefcaseBusiness,CalendarDays,ChartNoAxesColumn,CheckCircle2,ClipboardList,FileText,HardDrive,Inbox,UserRound,Users};
export const facultyNav = [
  ['dashboard', 'Overview', 'LayoutDashboard'],
  ['profile', 'My profile', 'UserRound'],
  ['resume', 'My resume', 'FileText'],
  ['demo-videos','Demo lectures','Video'],
  ['live-jobs','Live vacancies','Radio'],
  ['recommended','Recommended jobs','Sparkles'],
  ['saved', 'Saved jobs', 'Bookmark'],
  ['applications', 'Applications', 'ClipboardList'],
  ['interviews', 'Interviews & offers', 'CalendarDays'],
  ['feedback', 'Share feedback', 'MessageSquareQuote'],
  ['availability', 'Availability', 'Clock'],
  ['account', 'Account settings', 'Settings'],
];
export async function DashboardShell({user,role,active,children}){
 const {brand}=await getPublishedSite();
 const nav=modules.map(m=>[m.slug,m.label,m.icon]);
 const groups=role==='admin'?[['Overview',[nav[0],['studio','Website Studio','Palette'],['monitor','Website monitor','Activity'],['guide','Control centre guide','BookOpenCheck']]],['Recruitment',[...nav.slice(1,12),nav.find(x=>x[0]==='consultations')]],['Content & catalogue',nav.slice(12,20)],['Intelligence',[['matching','Smart matching','ScanSearch'],['imports','Faculty imports','FileUp'],['talent-library','Talent document centre','LibraryBig'],['demo-videos','Demo lecture library','Video'],['candidate-sharing','Candidate sharing','Share2'],['employers','Employer accounts','Building2']]],['Operations',nav.slice(20).filter(x=>x[0]!=='consultations')]]:[['My workspace',facultyNav]];
 return <PortalShell user={{name:user.name}} role={role} active={active} groups={groups} brand={brand}>{children}</PortalShell>;
}
export function DashHeader({ title, description, children }) {
  return (
    <div className="dash-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
export function Stats({ items }) {
  return (
    <div className="cards four stats">
      {items.map(({ label, value, icon }) => {
        const I = Icons[icon] || Icons.ChartNoAxesColumn;
        return (
          <div className="stat-card" key={label}>
            <div className="stat-icon">
              <I size={22} />
            </div>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        );
      })}
    </div>
  );
}
export function Status({ value }) {
  return (
    <span
      className={
        'status ' +
        (['published', 'active', 'placed', 'completed', 'selected'].includes(value)
          ? 'good'
          : ['rejected', 'closed', 'flagged'].includes(value)
            ? 'bad'
            : '')
      }
    >
      {String(value || 'pending').replaceAll('-', ' ')}
    </span>
  );
}
export function FacultyRecords({ rows, type }) {
  return rows.length ? (
    <div className="panel table-scroll">
      <table>
        <thead>
          <tr>
            <th>{type === 'saved' ? 'Vacancy' : 'Record'}</th>
            <th>Status</th>
            <th>Updated</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <strong>{r.title}</strong>
              </td>
              <td>
                <Status value={r.status} />
              </td>
              <td>{r.updated_at.slice(0, 10)}</td>
              <td>
                {['saved', 'application'].includes(type) ? (
                  <div><Link className="text-link" href={'/jobs/' + r.related_id}>View job</Link>{type==='application'&&<ConsentButton id={r.id} granted={!!r.data.shareConsentAt}/>}</div>
                ) : (
                  <div>
                    {r.data.scheduled?.replace('T', ' ')} {r.data.venue} {r.data.salary}{' '}
                    {r.data.joining}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="empty panel">
      <h3>No {type} records yet</h3>
      <p>Updates will appear here as you use the recruitment platform.</p>
      <Link href="/jobs" className="btn navy">
        Explore jobs
      </Link>
    </div>
  );
}
