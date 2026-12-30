// Run only against a disposable local development database, never production.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { modules } from '../src/lib/catalog.mjs';
import { getAuth } from '../src/lib/auth.mjs';
import { query, getPool, isLocal } from '../src/lib/db.mjs';
if (!isLocal()) throw new Error('Smoke test requires local mode.');
const base = process.env.APP_URL;
const stamp = randomUUID().slice(0, 8);
const adminEmail = 'qa-admin-' + stamp + '@example.invalid',
  facultyEmail = 'qa-faculty-' + stamp + '@example.invalid',
  pass = 'Disposable-QA-password-2026!';
const admin = await getAuth().api.signUpEmail({
  body: { name: 'QA Admin', email: adminEmail, password: pass },
});
await query('UPDATE "user" SET role=? WHERE id=?', ['admin', admin.user.id]);
const session = () => ({ cookie: '' });
async function request(path, { data, form, method, cookie, expected = 200 } = {}) {
  const headers = { Origin: base };
  if (cookie?.cookie) headers.Cookie = cookie.cookie;
  if (data) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + path, {
    method: method || (data || form ? 'POST' : 'GET'),
    headers,
    body: form || (data ? JSON.stringify(data) : undefined),
    redirect: 'manual',
  });
  const cookies = res.headers.getSetCookie();
  if (cookie && cookies.length) cookie.cookie = cookies.map((v) => v.split(';')[0]).join('; ');
  const contentType = res.headers.get('content-type') || '';
  const result = contentType.includes('application/json') ? await res.json() : await res.text();
  assert.equal(res.status, expected, path + ' ' + JSON.stringify(result).slice(0, 300));
  return result;
}
const aa = session(),
  ff = session(),
  other = session();
const action = (name, data, cookie, expected = 200) =>
  request('/api/actions?action=' + name, { data, cookie, expected });
await request('/api/health');
console.log('PASS database health');
const home = await request('/');
const initialFeed=await request('/api/live-jobs');
assert.deepEqual(Object.keys(initialFeed).sort(),['revision','total']);
assert(home.includes('Hiring · Live jobs'));
assert(home.includes('ic13-feed-status'));
assert(home.includes('ic-shield-modern.webp'));
assert(home.includes('Exceptional educators.'));
assert(home.includes('v14-hero'));
assert(home.includes('ic-help-trigger'));
assert(home.includes('v14-nav-header'));
assert(!home.includes('href="tel:+91"'));
assert(!home.includes('Example roles · layout preview only.'));
assert(!home.includes('Sample · not connected'));
assert(home.includes('tel:+919456101138'));
assert(home.includes('mailto:iitneetconsultancy@gmail.com'));
assert(home.includes('https://wa.me/919456101138'));
assert(home.includes('v14-menu-trigger'));
assert(home.includes('v12-corporate'));
assert(home.includes('data-display-mode="light"'));
assert(!home.includes('ic11-social-label'));
assert(!home.includes('Connect with Integrity'));
for(const name of ['Aakash Institute','ALLEN','PW'])assert(home.includes(name));
for(const logo of ['aakash','allen','motion','pw'])await request('/images/institution-'+logo+'.png');
assert(home.includes('v14-live-section'));
assert(home.includes('v14-directory'));
for(const text of ['For educators. For institutions.','Recruitment made for education.','Explore the latest teaching jobs','A search built around people.','Recruitment built on relationships.','Find your place in education.','Explore teaching opportunities by location','Your journey, made clearer.','Recruitment with insight, not guesswork.','Take the next step in your career.','One-to-one career consultation','Let your teaching speak for itself.','Education partnerships','Grow your academic career','Frequently asked questions','Discover opportunities by institution','Join our educator community','Make your next move with confidence','Career guidance team'])assert(home.includes(text),text);

assert(home.includes('ic11-connect-strip'));
assert((await request('/faq')).includes('faq-accordion'));
assert(home.includes('install-app-button'));
assert(!home.includes('mailto:recruitment@example.invalid'));
assert(!home.includes('href="/admin'));
const adminLogin = await request('/admin/login');
assert(adminLogin.includes('Administrator sign in'));
assert(adminLogin.includes("Install admin app"));
await request('/admin-login', { expected: 307 });
for(const page of ['/jobs','/hire-faculty','/contact','/about','/faq','/register'])assert((await request(page)).includes('ic-help-trigger'));
await request('/categories');
assert((await request('/about')).includes('compact-intro'));
assert((await request('/about')).includes('editorial-article'));
assert((await request('/faq')).includes('faq-accordion'));
console.log('PASS public routes');
await request('/api/auth/sign-in/email', {
  data: { email: adminEmail, password: pass },
  cookie: aa,
});
const adm = await request('/api/auth/get-session', { cookie: aa });
assert.equal(adm.user.role, 'admin');
await request('/api/site-studio',{expected:403});
assert((await request('/admin/studio',{cookie:aa})).includes('Website Studio'));
assert((await request('/admin/studio',{cookie:aa})).includes('Install admin app'));
const guide=await request('/admin/guide',{cookie:aa});assert(guide.includes('Control centre guide'));assert(guide.includes('Job vacancy management'));
await request('/admin/guide',{expected:307});
const previewHeaders=await fetch(base+'/admin/studio/preview',{headers:{Cookie:aa.cookie}});assert.equal(previewHeaders.headers.get('x-frame-options'),'SAMEORIGIN');assert(previewHeaders.headers.get('content-security-policy').includes("frame-ancestors 'self'"));
assert((await previewHeaders.text()).includes('Edit live hiring'));
const privateHeaders=await fetch(base+'/admin/studio',{headers:{Cookie:aa.cookie}});assert.equal(privateHeaders.headers.get('x-frame-options'),'DENY');
let studio=await request('/api/site-studio',{cookie:aa});
const original=structuredClone(studio.draft);
const edited=structuredClone(original);
edited.home.hero.title='QA Studio preview '+stamp;
edited.theme.defaultMode='dark';
edited.theme.dark.text='#F8F3FF';
edited.home.institutions.items.push({title:'QA institution '+stamp,image:'',href:'/jobs'});
edited.business.useStudioContacts=true;
edited.business.email='qa-contact-'+stamp+'@example.invalid';
edited.business.address='QA address '+stamp;
edited.business.hours='QA hours '+stamp;
edited.business.mapUrl='https://maps.google.com/maps?q=Example';
edited.business.showContactPreview=false;
edited.social.linkedin='https://www.linkedin.com/company/integrity-qa-example';
edited.help.label='QA Support '+stamp;
edited.header.announcementEnabled=true;
edited.header.announcementText='QA announcement '+stamp;
edited.banners.slides[0].title='QA scheduled banner '+stamp;
studio=await request('/api/site-studio',{cookie:aa,data:{action:'save',revision:studio.revision,config:edited}});
const draftHome=await request('/');
assert(!draftHome.includes(edited.home.hero.title));
assert(!draftHome.includes(edited.header.announcementText));
assert(!draftHome.includes(edited.help.label));
assert(!draftHome.includes(edited.social.linkedin));
assert(!draftHome.includes(edited.business.email));
const studioPreview=await request('/admin/studio/preview',{cookie:aa});
assert(studioPreview.includes(edited.home.hero.title));
assert(studioPreview.includes('data-display-mode="dark"'));
assert(draftHome.includes('data-display-mode="light"'));
assert(!draftHome.includes(edited.home.institutions.items.at(-1).title));
studio=await request('/api/site-studio',{cookie:aa,data:{action:'publish',revision:studio.revision,config:edited}});
const publishedHome=await request('/');
assert(publishedHome.includes(edited.home.hero.title));
assert(publishedHome.includes('data-display-mode="dark"'));
assert(publishedHome.includes(edited.theme.dark.text));
assert(publishedHome.includes(edited.home.institutions.items.at(-1).title));
assert(publishedHome.includes(edited.social.linkedin));
assert(publishedHome.includes(edited.business.email));
assert(publishedHome.includes(edited.business.address));
assert(publishedHome.includes(edited.business.hours));
assert(publishedHome.includes(edited.business.mapUrl));
assert(!publishedHome.includes('Sample · not connected'));
const contactPage=await request('/contact');
assert(contactPage.includes(edited.business.hours));
assert(contactPage.includes(edited.business.mapUrl));
assert(publishedHome.includes(edited.header.announcementText));
assert((await request('/jobs')).includes(edited.help.label));
assert.equal(studio.published.banners.slides[0].title,edited.banners.slides[0].title);
await request('/api/site-studio',{cookie:aa,data:{action:'save',revision:0,config:original},expected:409});
assert(studio.history.length>0);
const mediaForm=new FormData();
mediaForm.set('image',new File([readFileSync('public/branding/app-192.png')],'qa.png',{type:'image/png'}));
const uploaded=await request('/api/site-studio',{cookie:aa,form:mediaForm});
await request(uploaded.url);
studio=await request('/api/site-studio',{cookie:aa,data:{action:'publish',revision:studio.revision,config:original}});
assert((await request('/')).includes(original.home.hero.title));
const old=studio.history.find(x=>x.revision===studio.publishedRevision);
studio=await request('/api/site-studio',{cookie:aa,data:{action:'restore',revision:studio.revision,versionId:old.id}});
assert.equal(studio.draft.home.hero.title,original.home.hero.title);
assert((await request('/admin/studio',{cookie:aa})).includes('Website Studio'));
await request('/manifest.webmanifest');
await request('/robots.txt');
await request('/sitemap.xml');
await request('/sw.js');
console.log('PASS Studio authorization, draft isolation, preview, publishing, banners, social links, announcement, revision conflict, media upload, history restore and PWA/SEO routes');
const job = await action(
  'admin-create',
  {
    kind: 'job',
    status: 'published',
    data: {
      title: 'QA Physics Faculty ' + stamp,
      category: 'JEE Main & Advanced',
      subject: 'Physics',
      location: 'Delhi NCR',
      city: 'New Delhi', state: 'Delhi', joiningWindow:'Within ten days', urgent: true, noticeText: 'Urgent Physics '+stamp, salary: '₹60,000–80,000', salaryPeriod: 'Monthly', accommodation: 'Provided', food: 'Not provided',
      type: 'Full-time',
      description: 'Disposable test vacancy',
      institution:'QA institution',
      expiry: '2099-12-31',
    },
  },
  aa,
);
assert((await request('/jobs')).includes('QA Physics Faculty ' + stamp));
const afterPublish=await request('/api/live-jobs');assert.equal(afterPublish.total,initialFeed.total+1);assert.notEqual(afterPublish.revision,initialFeed.revision);
const duplicate=await action('admin-clone-job',{id:job.id},aa);const cloneRow=(await query('SELECT status,title,data FROM ic_records WHERE id=?',[duplicate.id]))[0];assert.equal(cloneRow.status,'draft');assert(!(await request('/jobs')).includes(cloneRow.title));assert.equal((await request('/api/live-jobs')).revision,afterPublish.revision);
await action('admin-update',{id:job.id,status:'closed'},aa);assert.equal((await request('/api/live-jobs')).total,initialFeed.total);await action('admin-update',{id:job.id,status:'published'},aa);assert.equal((await request('/api/live-jobs')).total,afterPublish.total);
assert(!(await request('/')).includes('Example roles · layout preview only.'));
assert((await request('/jobs/' + job.id)).includes('JobPosting'));
assert((await request('/')).includes('Urgent Physics '+stamp));
assert((await request('/')).includes('v7-live-job'));
assert((await request('/jobs/' + job.id)).includes('Not provided'));
assert((await request('/jobs/' + job.id)).includes('Within ten days'));
assert(
  (await request('/jobs?q=Physics&subject=Physics&location=Delhi')).includes(
    'QA Physics Faculty ' + stamp,
  ),
);
assert((await request('/jobs?q=QA%20institution')).includes('QA Physics Faculty '+stamp));
assert((await request('/')).includes('v14-live-section'));
assert((await request('/jobs?type=Full-time')).includes('QA Physics Faculty '+stamp));
assert(!(await request('/jobs?type=Part-time')).includes('QA Physics Faculty '+stamp));
const [publicJobRow]=await query('SELECT data FROM ic_records WHERE id=?',[job.id]);
const publicJobData=JSON.parse(publicJobRow.data);
await query('UPDATE ic_records SET data=? WHERE id=?',[JSON.stringify({...publicJobData,confidential:true,institution:'QA confidential '+stamp}),job.id]);
assert(!(await request('/jobs?q='+encodeURIComponent('QA confidential '+stamp))).includes('QA Physics Faculty '+stamp));
await query('UPDATE ic_records SET data=? WHERE id=?',[publicJobRow.data,job.id]);
console.log('PASS job publication, institution keyword search and confidential institution protection');
await request('/api/auth/sign-up/email', {
  data: { name: 'QA Faculty', email: facultyEmail, password: pass },
  cookie: ff,
});
const fac = await request('/api/auth/get-session', { cookie: ff });
assert.equal(fac.user.role, 'faculty');
assert((await request('/faculty/live-jobs',{cookie:ff})).includes('QA Physics Faculty '+stamp));
assert((await request('/faculty',{cookie:ff})).includes('Live teaching vacancies'));
await action('admin-clone-job',{id:job.id},ff,403);
await request('/api/site-studio',{cookie:ff,expected:403});
await request('/api/site-studio',{cookie:ff,data:{action:'publish',revision:0,config:original},expected:403});
const testMobile='9' + String(Date.now()).slice(-9);
await action(
  'profile',
  {
    name: 'QA Faculty',
    mobile: testMobile,
    category: 'JEE Main & Advanced',
    subjects: ['Physics'],
    qualification: 'MSc',
    experience: '5',
    locations: ['Delhi NCR'],
    consent: true,
  },
  ff,
);
await action('admin-create', { kind: 'job', data: {} }, ff, 403);
assert((await request('/faculty/recommended',{cookie:ff})).includes('QA Physics Faculty '+stamp));
const profile = (
  await query('SELECT id FROM ic_records WHERE owner_id=? AND kind=?', [fac.user.id, 'profile'])
)[0];
const form = new FormData();
form.set(
  'resume',
  new File([Buffer.from('%PDF-1.7\nTest-only file\n%%EOF')], 'qa.pdf', { type: 'application/pdf' }),
);
await request('/api/actions?action=resume', { form, cookie: ff });
const resume = (
  await query('SELECT id FROM ic_records WHERE owner_id=? AND kind=?', [fac.user.id, 'resume'])
)[0];
await request('/api/resume/' + resume.id, { expected: 404 });
await request('/api/resume/' + resume.id, { cookie: ff });
await request('/api/auth/sign-up/email', {
  data: { name: 'QA Other', email: 'qa-other-' + stamp + '@example.invalid', password: pass },
  cookie: other,
});
await request('/api/resume/' + resume.id, { cookie: other, expected: 404 });
const duplicateProfile=await action('profile',{
  name:'QA Other',mobile:testMobile,category:'JEE Main & Advanced',
  subjects:['Physics'],qualification:'MSc',experience:'5',locations:['Delhi NCR'],consent:true
},other,409);
assert.match(duplicateProfile.error,/mobile number is already associated/i);
assert(!/Failed query|INSERT INTO|params:/.test(duplicateProfile.error));
assert(!duplicateProfile.error.includes(testMobile));
console.log('PASS duplicate profile mobile rejected with safe feedback');
await request('/api/resume/' + resume.id, { cookie: aa });
assert(
  (await request('/admin/faculty-search?q=QA%20Faculty&subject=Physics', { cookie: aa })).includes(
    '/api/resume/' + resume.id,
  ),
);
assert(
  (await request('/admin/resumes?q=Physics', { cookie: aa })).includes('/api/resume/' + resume.id),
);
console.log('PASS faculty profile, searchable private resume, download and admin authorization');
await action('apply', { id: job.id }, ff);
await action('apply', { id: job.id }, ff, 409);
await action('save', { id: job.id }, ff);
await action('save', { id: job.id }, ff);
const application = (
  await query('SELECT id FROM ic_records WHERE owner_id=? AND kind=?', [fac.user.id, 'application'])
)[0];
await action('admin-update', { id: application.id, status: 'shortlisted' }, aa);
await action('admin-note', { id: profile.id, note: 'QA test follow-up' }, aa);
await action('admin-delete', { id: job.id }, aa);
await request('/jobs/' + job.id, { expected: 404 });
await action('admin-restore', { id: job.id }, aa);
await request('/jobs/' + job.id);
await action('contact', {
  name: 'QA Contact',
  email: 'qa@example.invalid',
  message: 'Test enquiry',
  consent: true,
});
const hireRequest=await action('hiring', {
  institute: 'QA Institute',
  name: 'QA Recruiter',
  email: 'qa@example.invalid',
  mobile: '9876543210',
  category: 'JEE Main & Advanced',
  requirements: 'Private requirement '+stamp,
  consent: true,
});
const enquiryDraft=await action('admin-enquiry-draft',{id:hireRequest.id,title:'Enquiry draft '+stamp,subject:'Physics',location:'Delhi NCR'},aa);
const ed=(await query('SELECT data,status,related_id FROM ic_records WHERE id=?',[enquiryDraft.id]))[0];assert.equal(ed.status,'draft');assert.equal(ed.related_id,hireRequest.id);assert(!ed.data.includes('Private requirement '+stamp));assert(!(await request('/jobs')).includes('Enquiry draft '+stamp));
console.log('PASS V13 public feed revision, faculty live vacancies, clone, enquiry-to-draft, preview security and control guide');
for (const route of [
  '/admin',
  ...modules.map((m) => '/admin/' + m.slug),
  '/faculty',
  '/faculty/profile',
  '/faculty/resume',
  '/faculty/applications',
  '/faculty/saved',
  '/faculty/interviews',
  '/faculty/availability',
  '/faculty/account',
])
  await request(route, { cookie: route.startsWith('/admin') ? aa : ff });
await request('/api/export?kind=application', { cookie: aa });
await request('/api/export?kind=application', { cookie: ff, expected: 403 });
await request('/admin', { expected: 307 });
await request('/faculty', { expected: 307 });
console.log(
  'PASS duplicate applications, shortlist, notes, recycle/restore, forms, dashboards and CSV authorization',
);
// V4 workflows: role isolation, real monitor, imported profile and private resume.
const elite=(op,data,cookie,expected=200)=>request('/api/elite?action='+op,{data,cookie,expected});
const match=await elite('match',{jobId:job.id},aa);
assert(match.rows.some(x=>x.id===profile.id&&x.score>60));
await elite('match',{jobId:job.id},ff,403);
const csv='name,mobile,email,category,subjects,qualification,experience\nQA Import,8'+String(Date.now()).slice(-9)+',import-'+stamp+'@example.invalid,NEET,Physics,MSc,6';
const preview=await elite('import-preview',{csv},aa);assert.equal(preview.rows[0].status,'Ready');
const imported=(await elite('import-commit',{csv,confirm:true},aa)).rows[0];assert.equal(imported.status,'Imported');
assert.equal((await elite('import-commit',{csv,confirm:true},aa)).rows[0].status,'Skipped');
const bulk=new FormData();bulk.set('id',imported.id);bulk.set('resume',new File([Buffer.from('%PDF-1.7\nTest only\n%%EOF')],imported.id+'.pdf',{type:'application/pdf'}));
await request('/api/elite?action=bulk-resume',{cookie:aa,form:bulk});
const importedDoc=(await query('SELECT id FROM ic_records WHERE related_id=? AND kind=?',[imported.id,'resume']))[0];
await request('/api/resume/'+importedDoc.id,{cookie:ff,expected:404});
await request('/api/resume/'+importedDoc.id,{cookie:aa});
const employerEmail='qa-employer-'+stamp+'@example.invalid';
await elite('employer-create',{name:'QA Employer',email:employerEmail,password:pass},aa);
const employer=session();await request('/api/auth/sign-in/email',{cookie:employer,data:{email:employerEmail,password:pass}});
assert.equal((await request('/api/auth/get-session',{cookie:employer})).user.role,'employer');
await request('/admin/studio',{cookie:employer,expected:307});
await request('/api/export?kind=profile',{cookie:employer,expected:403});
await request('/api/resume/'+resume.id,{cookie:employer,expected:404});
await elite('employer-request',{institute:'Employer only '+stamp,name:'QA Employer',mobile:'9876543210',category:'NEET',requirements:'Test hiring request',consent:true},employer);
assert((await request('/employer/requirements',{cookie:employer})).includes('Employer only '+stamp));
assert(!(await request('/employer/requirements',{cookie:employer})).includes('QA Institute'));
await request('/employer',{cookie:ff,expected:307});
await request('/api/metrics',{data:{path:'/jobs'},expected:204});
await request('/api/metrics',{data:{path:'/admin'},expected:400});
const health=await elite('monitor',{},aa);assert.equal(health.status,'ok');
for(const route of ['/admin/matching','/admin/imports','/admin/employers','/admin/monitor']){await request(route,{cookie:aa});await request(route,{cookie:ff,expected:307});}
const adminManifest=await request('/admin-app.webmanifest');assert(JSON.stringify(adminManifest).includes('Integrity Admin'));
assert((await request('/admin',{cookie:aa})).includes('/admin-app.webmanifest'));
assert((await request('/')).includes('/manifest.webmanifest'));
console.log('PASS V4 matching, duplicate-safe import, private document bulk upload, employer ownership and role isolation, metrics and separate PWA manifests');
const archived=new FormData();
archived.set('file',new File([Buffer.from('%PDF-1.4\nV6 synthetic archive '+stamp+'\n%%EOF')],'legacy-physics-'+stamp+'.pdf',{type:'application/pdf'}));
archived.set('consent','true');archived.set('candidate','Archive Test '+stamp);archived.set('tags','physics classical mechanics');
const legacy=await request('/api/talent-documents?action=local',{cookie:aa,form:archived});
await request('/api/resume/'+legacy.id,{cookie:aa});
await request('/api/resume/'+legacy.id,{cookie:ff,expected:404});
await request('/api/resume/'+legacy.id,{cookie:employer,expected:404});
assert((await request('/admin/talent-library?q=classical%20mechanics',{cookie:aa})).includes('legacy-physics-'+stamp));
await request('/api/talent-documents?action=edit',{cookie:aa,data:{id:legacy.id,candidate:'Archive Test',tags:'Quantum Physics',searchText:'JEE Advanced'}});assert((await request('/admin/talent-library?q=Quantum%20Physics',{cookie:aa})).includes('legacy-physics-'+stamp));
await request('/api/talent-documents?action=edit',{cookie:ff,data:{id:legacy.id,candidate:'Unauthorized'},expected:403});
await request('/admin/talent-library',{cookie:ff,expected:307});
console.log('PASS V6 unlinked document upload, metadata search, edit and private access isolation');
// V7 consent-based candidate sharing and private demo upload.
await action('admin-share',{id:application.id,email:employerEmail,authorized:true},aa,400);
await action('application-consent',{id:application.id,grant:true},ff);
await action('admin-share',{id:application.id,email:employerEmail,authorized:true},aa);
const shared=(await query("SELECT id FROM ic_records WHERE kind='candidate-share' AND related_id=?",[application.id]))[0];
assert((await request('/employer/candidates',{cookie:employer})).includes(profile.id)|| (await request('/employer/candidates',{cookie:employer})).includes('Shared candidates'));
await action('employer-review',{id:shared.id,decision:'interview-requested',note:'QA demo request'},employer);
await action('employer-review',{id:shared.id,decision:'declined'},ff,403);
await action('application-consent',{id:application.id,grant:false},ff);
assert.equal((await query('SELECT status FROM ic_records WHERE id=?',[shared.id]))[0].status,'revoked');
await action('employer-review',{id:shared.id,decision:'declined'},employer,403);
await request('/admin/candidate-sharing',{cookie:aa});
const video=new FormData();video.set('file',new File([Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(12)])],'qa-demo.mp4',{type:'video/mp4'}));video.set('title','QA Physics demonstration');video.set('consent','true');
const recording=await request('/api/demo-videos?action=local',{cookie:ff,form:video});
await request('/api/demo-videos/'+recording.id,{cookie:ff});
await request('/api/demo-videos/'+recording.id,{cookie:aa});
await request('/api/demo-videos/'+recording.id,{cookie:employer,expected:404});
await request('/api/demo-videos/'+recording.id,{expected:404});
assert((await request('/admin/demo-videos?q=Physics',{cookie:aa})).includes('QA Physics demonstration'));
assert((await request('/faculty/demo-videos',{cookie:ff})).includes('QA Physics demonstration'));
await request('/api/demo-videos?action=remove',{cookie:ff,data:{id:recording.id}});
await request('/api/demo-videos/'+recording.id,{cookie:ff,expected:404});
await request('/employer-services');await request('/career-services');
console.log('PASS V7 consent, share/revoke, employer review, private demo upload/read/search/removal and new public pages');
// V9: new enquiry is private and never an automatically confirmed appointment.
assert((await request('/')).includes('Since 2010'));
assert((await request('/')).includes('15K+'));
assert((await request('/demo-lectures')).includes('/faculty/demo-videos'));
assert((await request('/consultation')).includes('Preferred time'));
const booking={name:'QA Consultation '+stamp,email:'qa@example.invalid',mobile:'9876543210',alternateMobile:'9123456789',purpose:'Career guidance',preferredDate:'2099-12-31',preferredTime:'11:30',consent:true,staffNote:'Untrusted note'};
await action('consultation',{...booking,consent:false},undefined,400);
await action('consultation',{...booking,preferredDate:'2000-01-01'},undefined,400);
const consultation=await action('consultation',booking);
const savedConsult=(await query('SELECT status,data FROM ic_records WHERE id=?',[consultation.id]))[0];
assert.equal(savedConsult.status,'new');assert.equal(JSON.parse(savedConsult.data).staffNote,undefined);
await request('/admin/consultations',{expected:307});
await request('/admin/consultations',{cookie:ff,expected:307});
assert((await request('/admin/consultations',{cookie:aa})).includes(booking.name));
await action('admin-update',{id:consultation.id,status:'scheduled'},ff,403);
await action('admin-update',{id:consultation.id,status:'scheduled'},aa,400);
await action('admin-update',{id:consultation.id,status:'scheduled',data:{...booking,scheduled:'2099-12-31T11:30',staffNote:'QA confirmed'}},aa);
assert.equal((await query('SELECT status FROM ic_records WHERE id=?',[consultation.id]))[0].status,'scheduled');
await request('/api/export?kind=consultation',{cookie:aa});
await request('/api/export?kind=consultation',{cookie:ff,expected:403});
console.log('PASS V9 joining availability, public demo entry, milestones, consent, private consultation and scheduling authorization');
getPool().close();
