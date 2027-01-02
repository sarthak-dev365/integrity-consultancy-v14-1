'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  Download,
  Trash2,
  RotateCcw,
  Eye,
  Edit3,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { RecordForm, action, Feedback } from '@/components/forms';
import VacancyForm from './vacancy-form';
import {vacancyShareText,subjectsForJob,teachingModes,vacancyTypes} from '@/lib/vacancy.mjs';
import { getStatuses,joiningOptions } from '@/lib/catalog.mjs';
function Status({ value }) {
  return (
    <span
      className={
        'status ' +
        (['published', 'active', 'placed', 'completed', 'selected'].includes(value) ? 'good' : '')
      }
    >
      {String(value).replaceAll('-', ' ')}
    </span>
  );
}
const readonly = ['profile', 'resume', 'application', 'hiring', 'contact'];
export default function Workbench({
  kind,
  rows,
  total,
  page,
  q,
  status,
  base,
  deleted = false,
  notesById = {},
  resumeById = {},
  category,
  subject,
  location,
  minExperience,
  qualification, availability, salary,teachingMode,employmentType,
  fieldDefs,
  catalog,
  siteUrl,
}) {
  const fields = fieldDefs;
  const { categories: categoryOptions, subjects, locations } = catalog;
  const [selected, setSelected] = useState(null),
    [creating, setCreating] = useState(false),
    [feedback, setFeedback] = useState(null),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  const editable = !!fields[kind] && !readonly.includes(kind);
  const query = (p) =>
    base +
    '?' +
    new URLSearchParams({
      q: q || '',
      status: status || '',
      category: category || '',
      subject: subject || '',
      location: location || '',
      minExperience: minExperience || '',qualification:qualification||'',availability:availability||'',salary:salary||'',teachingMode:teachingMode||'',employmentType:employmentType||'',
      page: String(p),
    });
  async function run(name, data, confirmText) {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result=await action(name, data);
      if(['admin-clone-job','admin-enquiry-draft'].includes(name)){setSelected(null);router.push('/admin/jobs?q='+encodeURIComponent(result.id));router.refresh();return;}
      setFeedback({ message: 'Record updated.' });
      setSelected(null);
      router.refresh();
    } catch (e) {
      setFeedback({ message: e.message, error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="admin-toolbar">
        <form action={base} className="table-search">
          <div>
            <Search size={19} />
            <input type="search" aria-label="Search records" name="q" placeholder="Search title, ID or details" defaultValue={q || ''} />
          </div>
          {kind && (
            <select aria-label="Status" name="status" defaultValue={status || ''}>
              <option value="">All statuses</option>
              {getStatuses(kind).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
          {kind === 'profile' && (
            <>
              <select name="category" defaultValue={category || ''}>
                <option value="">All categories</option>
                {categoryOptions.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <select name="subject" defaultValue={subject || ''}>
                <option value="">All subjects</option>
                {subjects.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <select name="location" defaultValue={location || ''}>
                <option value="">All locations</option>
                {locations.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <input
                name="minExperience"
                type="number"
                min="0"
                placeholder="Min. experience (years)"
                defaultValue={minExperience || ''}
              />
              <input name="qualification" placeholder="Qualification" defaultValue={qualification||''}/>
              <input name="salary" placeholder="Expected salary keyword" defaultValue={salary||''}/>
              <select name="availability" defaultValue={availability||''}><option value="">All joining availability</option>{joiningOptions.map(x=><option key={x}>{x}</option>)}</select>
            </>
          )}
          {kind==='job'&&<>
            <select aria-label="Category" name="category" defaultValue={category||''}><option value="">All categories</option>{[...new Set([...(fields.job.find(f=>f.name==='category')?.options||[]),...(category?[category]:[])])].map(v=><option key={v}>{v}</option>)}</select>
            <select aria-label="Subject" name="subject" defaultValue={subject||''}><option value="">All subjects</option>{[...new Set([...subjects,...(subject?[subject]:[])])].map(v=><option key={v}>{v}</option>)}</select>
            <input aria-label="Location" name="location" placeholder="District, city or state" defaultValue={location||''}/>
            <select aria-label="Teaching mode" name="teachingMode" defaultValue={teachingMode||''}><option value="">All teaching modes</option>{teachingModes.map(v=><option key={v}>{v}</option>)}</select>
            <select aria-label="Employment type" name="employmentType" defaultValue={employmentType||''}><option value="">All employment types</option>{vacancyTypes.map(v=><option key={v}>{v}</option>)}</select>
          </>}
          <button className="btn navy sm">Search</button>
          {(q||status||category||subject||location||teachingMode||employmentType||minExperience||qualification||availability||salary)&&<Link prefetch={false} href={base} className="btn outline sm">Clear filters</Link>}
        </form>
        <div className="button-row">
          {kind && kind !== 'resume' && !deleted && (
            <a href={'/api/export?'+new URLSearchParams({kind,q:q||'',status:status||'',category:category||'',subject:subject||'',location:location||'',minExperience:minExperience||'',qualification:qualification||'',availability:availability||'',salary:salary||'',teachingMode:teachingMode||'',employmentType:employmentType||''})} className="btn outline sm">
              <Download size={16} /> CSV
            </a>
          )}
          {editable && kind!=='consultation' && !deleted && (
            <button
              className="btn orange sm"
              onClick={() => {
                setCreating(true);
                setSelected(null);
              }}
            >
              <Plus size={18} /> {kind==='job'?'Add vacancy':kind==='testimonial'?'Add faculty feedback':'Add record'}
            </button>
          )}
        </div>
      </div>
      <div className="master-result-count" role="status">{total.toLocaleString("en-IN")} {total===1?"record":"records"}{total>0&&" · Page "+page}</div>
      <Feedback {...feedback} />
      {creating && (
        <div className="panel form-panel">
          <div className="list-heading">
            <h2>{kind==='job'?'New job vacancy':kind==='testimonial'?'New public faculty feedback':'Add '+kind}</h2>
            <button className="btn outline sm" onClick={() => setCreating(false)}>
              Cancel
            </button>
          </div>
          {kind==='testimonial'&&<p className="muted">Use only genuine feedback explicitly approved for public display. A first name or initials may be used with permission. Faculty submissions appear as drafts here. Verify the experience and exact display consent before publishing; never enter confidential interview assessment notes.</p>}{kind==='job'?<VacancyForm fields={fields.job} siteUrl={siteUrl} after={()=>setCreating(false)}/>:<RecordForm
            fields={fields[kind]}
            operation="admin-create"
            adminKind={kind}
            statusOptions={getStatuses(kind)}
            label="Create record"
            after={() => setCreating(false)}
          />}
        </div>
      )}
      <div className="panel table-scroll">
        <div className="table-title">
          <h3>
            {total} {total === 1 ? 'record' : 'records'}
          </h3>
          <span className="muted small">Page {page}</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Record</th>
              <th>Status</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.title}</strong>
                  <small>{r.id}</small>
                  {r.kind === 'profile' && (
                    <small>
                      {r.data.category} ·{' '}
                      {Array.isArray(r.data.subjects) ? r.data.subjects.join(', ') : ''}
                    </small>
                  )}
                  {r.kind==='job'&&<small>{subjectsForJob(r.data).join(', ')} · {r.data.location}</small>}
                  {r.kind === 'resume' && <small>{r.displayFaculty}</small>}
                  {deleted && <small>{r.kind}</small>}
                </td>
                <td>
                  <Status value={r.status} />
                  {r.kind==='job'&&r.status==='published'&&r.data.expiry&&r.data.expiry<new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())&&<small>Expired · hidden publicly</small>}
                </td>
                <td>{r.updated_at.slice(0, 10)}</td>
                <td>
                  <div className="button-row">
                    {!deleted ? (
                      <>
                        <button
                          className="icon-btn"
                          title="View details"
                          onClick={() => {
                            setSelected(r);
                            setCreating(false);
                          }}
                        >
                          <Eye size={18} />
                        </button>
                        {r.kind === 'job' && r.status === 'published' && (
                          <a
                            className="icon-btn"
                            title="Share vacancy on WhatsApp"
                            href={
                              'https://wa.me/?text=' +
                              encodeURIComponent(vacancyShareText(r,siteUrl))
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <FileText size={18} />
                          </a>
                        )}
                        {r.kind === 'profile' && resumeById[r.id] && (
                          <a
                            className="icon-btn"
                            title="Download faculty resume"
                            href={'/api/resume/' + resumeById[r.id].id}
                          >
                            <Download size={18} />
                          </a>
                        )}
                        {r.kind === 'resume' && (
                          <a
                            className="icon-btn"
                            title="Download resume"
                            href={'/api/resume/' + r.id}
                          >
                            <Download size={18} />
                          </a>
                        )}
                        <button
                          disabled={busy}
                          className="icon-btn red"
                          title="Move to recycle bin"
                          onClick={() =>
                            run(
                              'admin-delete',
                              { id: r.id },
                              'Move this record to the recycle bin?',
                            )
                          }
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    ) : (
                      <button
                        className="btn outline sm"
                        disabled={busy}
                        onClick={() => run('admin-restore', { id: r.id }, 'Restore this record?')}
                      >
                        <RotateCcw size={16} /> Restore
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan="4" className="table-empty">
                  No matching records. {editable&&kind!=='consultation' ? 'Use Add record to create one.' : ''}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="pagination">
          {page > 1 && (
            <a href={query(page - 1)} className="btn outline sm">
              <ChevronLeft size={16} /> Previous
            </a>
          )}
          {total > page * 20 && (
            <a href={query(page + 1)} className="btn outline sm">
              Next <ChevronRight size={16} />
            </a>
          )}
        </div>
      </div>
      {selected && (
        <section className="panel form-panel">
          <div className="list-heading">
            <div>
              <h2>{selected.title}</h2>
              <p className="muted">{selected.id}</p>
            </div>
            <button className="btn outline sm" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          {selected.kind==='job'&&<div className="ic13-record-tools"><button className="btn outline sm" disabled={busy} onClick={()=>run('admin-clone-job',{id:selected.id},'Create a private draft copy?')}>Duplicate as draft</button>{selected.status==='published'&&<a className="btn outline sm" href={siteUrl+'/jobs/'+selected.id} target="_blank" rel="noopener noreferrer">Open public listing</a>}<Link className="btn outline sm" href="/admin/studio?tab=home&section=live">Edit live feed layout</Link></div>}
          {selected.kind==='hiring'&&<section className="ic13-record-tools panel"><div><h3>Create vacancy draft from this enquiry</h3><p>Copy verified role requirements only. Contact details and private requirements are not carried into public copy. Review the draft before publishing.</p></div><form className="form-stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run('admin-enquiry-draft',{id:selected.id,title:f.get('title'),subject:f.get('subject'),location:f.get('location')});}}><label>Job title<input name="title" required defaultValue={(selected.data.subject||selected.data.category)+' Faculty'}/></label><label>Subject<select name="subject" required defaultValue={selected.data.subject||''}><option value="">Choose subject</option>{subjects.map(x=><option key={x}>{x}</option>)}</select></label><label>Location<input name="location" required defaultValue={selected.data.location||''}/></label><button className="btn navy sm" disabled={busy}>Create private vacancy draft</button></form></section>}
          {selected.kind==='job'?<VacancyForm key={selected.id} fields={fields.job} initial={selected.data} initialStatus={selected.status} id={selected.id} siteUrl={siteUrl} after={()=>setSelected(null)}/> : fields[selected.kind] && !readonly.includes(selected.kind) ? (
            <RecordForm
              fields={fields[selected.kind]}
              initial={selected.data}
              operation="admin-update"
              adminKind={selected.kind}
              id={selected.id}
              statusOptions={getStatuses(selected.kind)}
              initialStatus={selected.status}
              label="Save changes"
              after={() => setSelected(null)}
            />
          ) : (
            <>
              <dl className="details-list">
                {Object.entries(selected.data)
                  .filter(([key]) => !['storageId', 'sha256'].includes(key))
                  .map(([key, val]) => (
                    <div key={key} className="detail-row">
                      <dt>{key.replace(/([A-Z])/g, ' $1')}</dt>
                      <dd>{Array.isArray(val) ? val.join(', ') : String(val ?? '')}</dd>
                    </div>
                  ))}
              </dl>
              <form
                className="form-stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  run('admin-update', {
                    id: selected.id,
                    status: new FormData(e.currentTarget).get('status'),
                  });
                }}
              >
                <label>
                  Status
                  <select aria-label="Status" name="status" defaultValue={selected.status}>
                    {getStatuses(selected.kind).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <button className="btn navy" disabled={busy}>
                  Update status
                </button>
              </form>
              {selected.kind==='application'&&<section className="notes"><h3>Authorised candidate summary</h3><p>{selected.data.shareConsentAt?'Candidate consent recorded.':'Candidate has not granted sharing consent.'}</p><form className="form-stack" onSubmit={e=>{e.preventDefault();const d=new FormData(e.currentTarget);run('admin-share',{id:selected.id,email:d.get('email'),authorized:d.has('authorized')});}}><label>Approved employer email<input name="email" type="email" required/></label><label className="check"><input type="checkbox" name="authorized" required/> This institution is authorised to review this vacancy and candidate summary.</label><button disabled={busy||!selected.data.shareConsentAt||!['shortlisted','profile-shared'].includes(selected.status)} className="btn navy">Share professional summary</button></form></section>}
              {selected.kind === 'profile' && (
                <div className="notes">
                  <details><summary>Edit faculty profile</summary><RecordForm fields={fields.profile} initial={selected.data} operation="admin-profile-edit" adminKind="profile" id={selected.id} label="Save profile details" after={()=>setSelected(null)}/></details><h3>Faculty contact</h3><div className="button-row">{selected.data.mobile&&<a className="btn outline sm" href={"tel:+91"+selected.data.mobile}>Call candidate</a>}{selected.data.alternateMobile&&<a className="btn outline sm" href={"tel:+91"+selected.data.alternateMobile}>Call alternative</a>}{(selected.data.whatsapp||selected.data.mobile)&&<a className="btn outline sm" href={"https://wa.me/91"+(selected.data.whatsapp||selected.data.mobile)+"?text="+encodeURIComponent("Hello, this is Integrity Consultancy regarding recruitment opportunities.")} target="_blank" rel="noopener noreferrer">WhatsApp candidate</a>}</div><h3>Faculty resume</h3>
                  {resumeById[selected.id] ? (
                    <div className="button-row">
                      <span>{resumeById[selected.id].filename}{resumeById[selected.id].scanStatus==='not-scanned'?' — Not malware scanned':''}</span>
                      <a className="btn navy sm" href={'/api/resume/' + resumeById[selected.id].id}>
                        <Download size={16} /> Download
                      </a>
                      {resumeById[selected.id].ext === 'pdf' && resumeById[selected.id].scanStatus!=='not-scanned' && (
                        <a
                          className="btn outline sm"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={'/api/resume/' + resumeById[selected.id].id + '?preview=1'}
                        >
                          <Eye size={16} /> Preview
                        </a>
                      )}
                    </div>
                  ) : (
                    <p>No resume uploaded.</p>
                  )}
                  <h3 style={{ marginTop: 20 }}>Internal follow-up notes</h3>
                  {(notesById[selected.id] || []).map((n) => (
                    <div className="note" key={n.id}>
                      <p>{n.data.note}</p>
                      <small>{n.created_at.slice(0, 10)}{n.data.followUp&&' · Follow-up '+n.data.followUp}</small>
                    </div>
                  ))}
                  <form
                    className="form-stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run('admin-note', {
                        id: selected.id,
                        note: new FormData(e.currentTarget).get('note'),followUp:new FormData(e.currentTarget).get('followUp'),
                      });
                    }}
                  >
                    <label>
                      Add note
                      <textarea name="note" required />
                    </label>
                    <label>Follow-up date<input type="date" name="followUp"/></label>
                    <button className="btn outline" disabled={busy}>
                      Save internal note
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
