import { z } from 'zod';
import {assertFeedbackPublication} from '@/lib/public-feedback.mjs';
import { currentUser } from '@/lib/auth.mjs';
import { query } from '@/lib/db.mjs';
import { getCatalog, fieldsWithCatalog } from '@/lib/catalog-runtime.mjs';
import { fields, getStatuses } from '@/lib/catalog.mjs';
import { assertOrigin, clean } from '@/lib/security.mjs';
import {
  createRecord,
  updateRecord,
  softDelete,
  restore,
  getRecord,
  profileFor,
  listRecords,
  validateData,
  jobOpen,
  rateLimit,
  audit,
} from '@/lib/records.mjs';
import { storeResume, removeResume } from '@/lib/storage.mjs';
export const runtime = 'nodejs';
const fail = (message, status = 400) =>
  Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
const ok = (data = {}) =>
  Response.json({ ok: true, ...data }, { headers: { 'Cache-Control': 'no-store' } });
const deny = (message = 'Access denied') => Object.assign(new Error(message), { status: 403 });
const requireFaculty = (user) => {
  if (!user || user.role !== 'faculty') throw deny('Faculty login required.');
};
const requireAdmin = (user) => {
  if (user?.role !== 'admin') throw deny('Administrator login required.');
};
export async function POST(req) {
  let action;
  try {
    assertOrigin(req);
    if (Number(req.headers.get('content-length') || 0) > 4 * 1024 * 1024)
      return fail('Request too large', 413);
    action = new URL(req.url).searchParams.get('action');
    if (['hiring','contact','consultation'].includes(action)) {
      await rateLimit('public:' + action, 30);
      const raw = z.record(z.string(), z.unknown()).parse(await req.json());
      if (raw.website) return ok();
      if (raw.consent !== true) throw new Error('Consent is required.');
      const data = validateData(action, raw, fieldsWithCatalog(await getCatalog()));
      if(action==='consultation'){
        delete data.scheduled; delete data.staffNote;
        const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
        const today=parts.year+'-'+parts.month+'-'+parts.day;
        if(data.preferredDate < today)throw Error('Choose today or a future consultation date.');
        data.consentAt=new Date().toISOString();
      }
      const r = await createRecord(action, { data, status: 'new' }, 'public');
      return ok({ id: r.id });
    }
    const user = await currentUser(req.headers);
    if (!user) return fail('Please sign in.', 401);
    await rateLimit('user:' + user.id, 40);
    if (action === 'resume') {
      if(process.env.MALWARE_SCAN_MODE==='local-queue')throw Error('Use the private queued document upload instead.');
      requireFaculty(user);
      const profile = await profileFor(user.id);
      if (!profile) throw new Error('Complete your faculty profile first.');
      const form = await req.formData(),
        file = form.get('resume');
      if (!(file instanceof File) || file.size > 3 * 1024 * 1024)
        throw new Error('Select a resume no larger than 3 MB.');
      const previous = (await listRecords({ kind: 'resume', owner: user.id, limit: 1 })).rows[0];
      const meta = await storeResume(file);
      try {
        if (previous)
          await updateRecord(
            previous.id,
            { data: meta, title: meta.filename, status: 'active' },
            user.id,
          );
        else
          await createRecord(
            'resume',
            {
              data: meta,
              owner: user.id,
              related: profile.id,
              unique: 'resume:' + user.id,
              title: meta.filename,
              status: 'active',
            },
            user.id,
          );
      } catch (e) {
        await removeResume(meta).catch(() => {});
        throw e;
      }
      if (previous)
        await removeResume(previous.data).catch(() =>
          audit(user.id, 'storage-cleanup-pending', previous.id),
        );
      return ok();
    }
    const raw = z.record(z.string(), z.unknown()).parse(await req.json());
    if(action==='faculty-feedback'){
      requireFaculty(user);
      if(process.env.REQUIRE_EMAIL_VERIFICATION==='true'&&!user.emailVerified)throw deny('Verify your email before sharing feedback.');
      if(raw.publicationConsent!==true)throw Error('Public display consent is required.');
      const data=validateData('testimonial',{title:'Faculty feedback',person:raw.person,facultyRole:raw.facultyRole,feedbackStage:raw.feedbackStage,rating:raw.rating,body:raw.body,publicationConsent:true});
      if(!data.feedbackStage||!data.rating||data.body.length<15||data.body.length>1500||data.person.length>100||data.facultyRole.length>100)throw Error('Choose the experience and enter feedback of 15–1500 characters with a short display name and role.');
      assertFeedbackPublication(data,'published');
      const existing=await listRecords({kind:'testimonial',owner:user.id,limit:5});
      if(existing.total>=5)throw Error('You have reached the feedback submission limit. Contact our team if you need to submit another.');
      const r=await createRecord('testimonial',{owner:user.id,data,status:'draft'},user.id);
      return ok({id:r.id});
    }
    if(action==='faculty-feedback-withdraw'){
      requireFaculty(user);
      const r=await getRecord(clean(raw.id));
      if(r?.kind!=='testimonial'||r.owner_id!==user.id)throw deny();
      await updateRecord(r.id,{status:'archived',data:{...r.data,publicationConsent:false}},user.id);
      return ok();
    }
    if (action === 'profile') {
      requireFaculty(user);
      const data = validateData('profile', raw, fieldsWithCatalog(await getCatalog()));
      const profile = await profileFor(user.id);
      if (!profile && raw.consent !== true) throw new Error('Consent is required.');
      data.email = user.email;
      data.consentAt = profile?.data.consentAt || new Date().toISOString();
      if (profile)
        await updateRecord(
          profile.id,
          { data, title: data.name, unique: 'mobile:' + data.mobile },
          user.id,
        );
      else
        await createRecord(
          'profile',
          {
            data,
            owner: user.id,
            unique: 'mobile:' + data.mobile,
            title: data.name,
            status: 'active',
          },
          user.id,
        );
      return ok();
    }
    if (action === 'apply' || action === 'save') {
      requireFaculty(user);
      const p = await profileFor(user.id);
      if (!p) throw new Error('Complete your faculty profile first.');
      if (p.status === 'deletion-requested' || p.status === 'inactive')
        throw new Error('Your profile is not active.');
      const job = await getRecord(clean(raw.id));
      if (!jobOpen(job)) throw new Error('This job is no longer accepting applications.');
      const kind = action === 'apply' ? 'application' : 'saved';
      const previous = (await listRecords({ kind, owner: user.id, related: job.id, limit: 1 }))
        .rows[0];
      if (previous) {
        if (action === 'save') {
          await query('DELETE FROM ic_records WHERE id=? AND owner_id=?', [previous.id, user.id]);
          return ok({ saved: false });
        }
        return fail('You already applied for this job.', 409);
      }
      if (
        action === 'apply' &&
        !(await listRecords({ kind: 'resume', owner: user.id, limit: 1 })).rows.length
      )
        throw new Error('Upload your resume before applying.');
      await createRecord(
        kind,
        {
          owner: user.id,
          related: job.id,
          unique: kind + ':' + user.id + ':' + job.id,
          title: job.title,
          status: action === 'apply' ? 'submitted' : 'active',
          data: {
            facultyId: p.id,
            jobId: job.id,
            category: Array.isArray(job.data.category)?job.data.category.join(", "):job.data.category,
            subject: Array.isArray(job.data.subject)?job.data.subject.join(", "):job.data.subject,
            location: job.data.location,
            shareConsentAt:action==='apply'&&raw.shareConsent===true?new Date().toISOString():null,
          },
        },
        user.id,
      );
      return ok({ saved: true });
    }
    if(action==='application-consent'){
      requireFaculty(user);const r=await getRecord(clean(raw.id));
      if(r?.kind!=='application'||r.owner_id!==user.id)throw deny();
      if(raw.grant!==true){const shares=await listRecords({kind:'candidate-share',related:r.id,limit:200});for(const row of shares.rows)await updateRecord(row.id,{status:'revoked'},user.id);}
      await updateRecord(r.id,{data:{...r.data,shareConsentAt:raw.grant===true?new Date().toISOString():null}},user.id);return ok();
    }
    if(action==='employer-review'){
      if(user.role!=='employer')throw deny();const r=await getRecord(clean(raw.id));
      if(r?.kind!=='candidate-share'||r.owner_id!==user.id||!['active','interview-requested','declined'].includes(r.status))throw deny();
      const app=await getRecord(r.related_id);
      const profile=await getRecord(r.data.facultyId);if(app?.kind!=='application'||!app.data.shareConsentAt||profile?.kind!=='profile'||['inactive','deletion-requested'].includes(profile.status))throw deny('Candidate consent is no longer available.');
      const status=raw.decision==='interview-requested'?'interview-requested':raw.decision==='declined'?'declined':null;
      if(!status)throw Error('Invalid decision.');
      await updateRecord(r.id,{status,data:{...r.data,employerNote:clean(raw.note,1000)}},user.id);return ok();
    }
    if (action === 'deletion-request') {
      requireFaculty(user);
      const p = await profileFor(user.id);
      if (!p) throw new Error('Profile not found');
      await updateRecord(p.id, { status: 'deletion-requested' }, user.id);
      return ok();
    }
    requireAdmin(user);
    if(action==='admin-clone-job'||action==='admin-enquiry-draft'){
      const source=await getRecord(clean(raw.id));
      const fromEnquiry=action==='admin-enquiry-draft';
      if(source?.kind!==(fromEnquiry?'hiring':'job'))throw Error('Choose a valid source record.');
      const definitions=fieldsWithCatalog(await getCatalog());
      const d=source.data;
      // Enquiry contact fields and free-text requirements never become public job copy automatically.
      const rawJob=fromEnquiry?{title:clean(raw.title)||d.subject+' Faculty',category:d.category,subject:raw.subject||d.subject,location:raw.location||d.location,institution:d.institute,positions:d.positions,qualification:d.qualification,experience:d.experience,salary:d.salary,joiningWindow:d.joiningWindow,joining:d.joining,confidential:true,featured:false,urgent:false,description:''}:{...d,title:clean(raw.title)||source.title+' — copy',expiry:'',joining:'',featured:false,urgent:false,noticeText:''};
      const data=validateData('job',rawJob,definitions);
      const r=await createRecord('job',{data,status:'draft',related:fromEnquiry?source.id:null,unique:fromEnquiry?'job-from-hiring:'+source.id:null,title:data.title},user.id);
      return ok({id:r.id});
    }
    if(action==='admin-share'){
      const app=await getRecord(clean(raw.id));
      if(app?.kind!=='application'||!app.data.shareConsentAt||!['shortlisted','profile-shared'].includes(app.status))throw Error('Shortlist the application and obtain candidate consent first.');
      if(raw.authorized!==true)throw Error('Confirm the institution is authorised for this vacancy.');
      const [employer]=await query('SELECT id FROM "user" WHERE LOWER(email)=? AND role=?',[clean(raw.email,254).toLowerCase(),'employer']);
      const p=await getRecord(app.data.facultyId);
      if(!employer||p?.kind!=='profile'||p.owner_id!==app.owner_id||['inactive','deletion-requested'].includes(p.status))throw Error('Active candidate and approved employer account required.');
      const data={applicationId:app.id,jobId:app.related_id,jobTitle:app.title,facultyId:p.id,name:p.data.name,category:p.data.category,subjects:p.data.subjects,qualification:p.data.qualification,experience:p.data.experience,city:p.data.city,availability:p.data.availability};
      const old=(await listRecords({kind:'candidate-share',owner:employer.id,related:app.id,limit:1})).rows[0];
      if(old)await updateRecord(old.id,{status:'active',data},user.id);
      else await createRecord('candidate-share',{owner:employer.id,related:app.id,unique:'share:'+employer.id+':'+app.id,status:'active',title:p.title,data},user.id);
      await updateRecord(app.id,{status:'profile-shared'},user.id);return ok();
    }
    if(action==='admin-profile-edit'){
      const r=await getRecord(clean(raw.id));if(r?.kind!=='profile')throw Error('Faculty record not found.');
      const data=validateData('profile',raw.data||{},fieldsWithCatalog(await getCatalog()));
      await updateRecord(r.id,{data:{...r.data,...data},title:data.name,unique:'mobile:'+data.mobile},user.id);return ok();
    }
    if (action === 'admin-create') {
      const kind = raw.kind;
      if (!fields[kind] || ['profile', 'hiring', 'contact', 'consultation'].includes(kind))
        throw new Error('This record is created through its own workflow.');
      const data = validateData(kind, raw.data || {}, fieldsWithCatalog(await getCatalog()));
      let owner = null;
      if (data.facultyId) {
        const p = await getRecord(data.facultyId);
        if (p?.kind !== 'profile') throw new Error('Invalid faculty ID');
        owner = p.owner_id;
      }
      if (data.jobId) {
        const j = await getRecord(data.jobId);
        if (j?.kind !== 'job') throw new Error('Invalid vacancy ID');
      }
      const status = raw.status || getStatuses(kind)[0];
      if (!getStatuses(kind).includes(status)) throw new Error('Invalid status');
      if(kind==='testimonial')assertFeedbackPublication(data,status);
      const r = await createRecord(
        kind,
        {
          data,
          owner,
          related: data.facultyId || null,
          status,
          unique: ['category', 'subject'].includes(kind)
            ? 'catalog:' + kind + ':' + data.title
            : null,
        },
        user.id,
      );
      return ok({ id: r.id });
    }
    if (action === 'admin-update') {
      const r = await getRecord(clean(raw.id));
      if (!r) throw new Error('Record not found.');
      let data = r.data;
      if (
        raw.data &&
        fields[r.kind] &&
        !['profile', 'contact', 'hiring', 'resume'].includes(r.kind)
      ) {
        data = validateData(r.kind, raw.data, fieldsWithCatalog(await getCatalog()));
        if(r.kind==='consultation')data.consentAt=r.data.consentAt;
        if (data.facultyId !== r.data.facultyId || data.jobId !== r.data.jobId)
          throw new Error('Create a new record to change faculty or vacancy links.');
      }
      if(r.kind==='testimonial')assertFeedbackPublication(data,raw.status||r.status);
      if(r.kind==='consultation'&&raw.status==='scheduled'&&!data.scheduled)throw Error('Enter the confirmed appointment date and time before scheduling.');
      await updateRecord(r.id, { data, status: raw.status, title: data.title || data.name || r.title }, user.id);
      return ok();
    }
    if (action === 'admin-delete' || action === 'admin-restore') {
      const id = clean(raw.id);
      if (action === 'admin-delete') await softDelete(id, user.id);
      else await restore(id, user.id);
      return ok();
    }
    if (action === 'admin-note') {
      const p = await getRecord(clean(raw.id));
      if (p?.kind !== 'profile') throw new Error('Faculty not found');
      const note = clean(raw.note, 4000);
      if (!note) throw new Error('Enter a note.');
      await createRecord(
        'note',
        {
          data: { note, facultyId: p.id, followUp: /^\d{4}-\d{2}-\d{2}$/.test(String(raw.followUp||''))?raw.followUp:'' },
          related: p.id,
          title: 'Internal follow-up',
          status: 'active',
        },
        user.id,
      );
      return ok();
    }
    return fail('Unknown operation', 404);
  } catch (e) {
    const message = String(e?.message || 'Request failed');
    if (e?.code === 'IC_DB_CONFLICT' || /UNIQUE constraint|duplicate key/i.test(message)) {
      if (action === 'profile' || action === 'admin-profile-edit') {
        if (e?.conflict === 'profile-owner')
          return fail('A profile already exists for this account. Refresh My profile or contact support.', 409);
        if (e?.conflict === 'record-key')
          return fail('This mobile number is already associated with a profile, including archived profiles. Use the existing profile or contact support.', 409);
        return fail('A profile or mobile number already exists. Check your existing record or contact support.', 409);
      }
      return fail('This mobile number, profile or application already exists.', 409);
    }
    if (
      e?.code === 'IC_DB_UNAVAILABLE' || /Failed query:|SQLITE|syntax error|database|connection|relation .*does not exist|password authentication/i.test(
        message,
      )
    ) {
      console.error('Operation failed (database)');
      return fail('Service unavailable. Check configuration.', 503);
    }
    return fail(message.slice(0, 240), e.status || 400);
  }
}
