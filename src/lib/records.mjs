import {publicFeedbackRecord} from './public-feedback.mjs';
import {todayIndia} from './live-jobs.mjs';
import { randomUUID } from 'node:crypto';
import { query, isLocal } from './db.mjs';
import { clean, normalizePhone } from './security.mjs';
import { fields, getStatuses } from './catalog.mjs';
import { vacancySelections, vacancyLocation, vacancySalary, vacancyRounds, vacancyTypes, teachingModes, vacancyModes, vacancyCategories, jobOptions } from './vacancy.mjs';

const parse = (r) => (r ? { ...r, data: JSON.parse(r.data) } : null);
export async function getRecord(id, includeDeleted = false) {
  return parse(
    (
      await query(
        'SELECT * FROM ic_records WHERE id=?' + (includeDeleted ? '' : ' AND deleted_at IS NULL'),
        [id],
      )
    )[0],
  );
}
export async function listRecords({
  kind,
  owner,
  related,
  status,
  q,
  deleted = false,
  publicOnly = false,
  category,
  subject,
  location,
  minExperience,
  qualification,
  availability,
  salary,
  teachingMode,
  employmentType,
  candidateExperience,
  featured,
  urgent,
  sort,
  limit = 50,
  page = 1,
  withTotal = true,
} = {}) {
  const where = [deleted ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'],
    args = [];
  if (kind) {
    where.push('kind=?');
    args.push(kind);
  }
  if (owner) {
    where.push('owner_id=?');
    args.push(owner);
  }
  if (related) {
    where.push('related_id=?');
    args.push(related);
  }
  if (status) {
    where.push('status=?');
    args.push(status);
  }
  const jsonField = (key) =>
    isLocal() ? "json_extract(data,'$." + key + "')" : "(CAST(data AS jsonb)->>'" + key + "')";
  if (q) {
    const s = '%' + clean(q).toLowerCase() + '%';
    if (publicOnly && kind === 'job') {
      where.push(
        '(LOWER(title) LIKE ? OR LOWER(' +
          jsonField('subject') +
          ') LIKE ? OR LOWER(' +
          jsonField('category') +
          ') LIKE ? OR LOWER(' +
          jsonField('description') +
          ') LIKE ? OR LOWER(' + jsonField('location') + ') LIKE ? OR (COALESCE(LOWER(CAST(' + jsonField('confidential') + " AS TEXT)), 'false') NOT IN ('true','1') AND LOWER(" + jsonField('institution') + ') LIKE ?))',
      );
      args.push(s, s, s, s, s, s);
    } else if (kind === 'resume'||kind==='demo-video') {
      where.push(
        "(LOWER(title) LIKE ? OR LOWER(data) LIKE ? OR LOWER(id) LIKE ? OR EXISTS (SELECT 1 FROM ic_records p WHERE p.kind='profile' AND p.deleted_at IS NULL AND (p.id=ic_records.related_id OR p.owner_id=ic_records.owner_id) AND (LOWER(p.title) LIKE ? OR LOWER(p.data) LIKE ? OR LOWER(p.id) LIKE ?)))",
      );
      args.push(s, s, s, s, s, s);
    } else {
      where.push('(LOWER(title) LIKE ? OR LOWER(data) LIKE ? OR LOWER(id) LIKE ?)');
      args.push(s, s, s);
    }
  }

  // Match a selected value exactly, including multiple values stored as JSON arrays.
  function jobChoice(column, plural, values) {
    const marks=values.map(()=>'?').join(',');
    const array=(key)=>isLocal()?`EXISTS (SELECT 1 FROM json_each(CASE WHEN json_type(data,'$.${key}')='array' THEN json_extract(data,'$.${key}') ELSE '[]' END) v WHERE LOWER(CAST(v.value AS TEXT)) IN (${marks}))`:`EXISTS (SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(CAST(data AS jsonb)->'${key}')='array' THEN CAST(data AS jsonb)->'${key}' ELSE '[]'::jsonb END) v(value) WHERE LOWER(v.value) IN (${marks}))`;
    where.push(`(LOWER(${jsonField(column)}) IN (${marks}) OR ${array(plural)} OR ${array(column)})`);
    args.push(...values,...values,...values);
  }
  const filterValues=value=>[...new Set((Array.isArray(value)?value:[value]).map(v=>clean(v).toLowerCase()).filter(Boolean))].slice(0,20);
  if (category) {
    const values=filterValues(category);
    if(values.length&&kind==='job'){
      const aliases={'jee':['jee','jee main','jee advanced','jee main & advanced'],'jee main':['jee','jee main','jee main & advanced'],'jee advanced':['jee','jee advanced','jee main & advanced'],'jee main & advanced':['jee','jee main','jee advanced','jee main & advanced']};
      jobChoice('category','categories',[...new Set(values.flatMap(v=>Object.hasOwn(aliases,v)?aliases[v]:[v]))]);
    }else if(values.length){where.push('LOWER(' + jsonField('category') + ') IN ('+values.map(()=>'?').join(',')+')');args.push(...values);}
  }
  if (subject) {
    const values=filterValues(subject);
    if(values.length&&kind==='job')jobChoice('subject','subjects',values);
    else if(values.length){where.push('('+values.map(()=> 'LOWER(' + jsonField(kind === 'profile' ? 'subjects' : 'subject') + ') LIKE ?').join(' OR ')+')');args.push(...values.map(v=>'%'+v+'%'));}
  }
  if (location) {
    const key = kind === 'profile' ? 'locations' : 'location';
    where.push('(LOWER(' + jsonField(key) + ') LIKE ? OR LOWER(' + jsonField('city') + ') LIKE ? OR LOWER(' + jsonField('state') + ') LIKE ?)');
    args.push(...Array(3).fill('%' + clean(location).toLowerCase() + '%'));
  }
  if (
    minExperience !== undefined &&
    minExperience !== '' &&
    Number.isFinite(Number(minExperience)) &&
    Number(minExperience) >= 0
  ) {
    where.push('CAST(COALESCE(NULLIF(' + jsonField('experience') + ",''),'0') AS REAL)>=?");
    args.push(Number(minExperience));
  }
  for(const [key,value] of [['qualification',qualification],['availability',availability],['salary',salary]]){
    if(kind==='profile'&&value){where.push('LOWER('+jsonField(key)+') LIKE ?');args.push('%'+clean(value).toLowerCase()+'%');}
  }
  if(kind==='job'){
    if(teachingMode){const modes=filterValues(teachingMode).flatMap(v=>['offline','offline / classroom'].includes(v)?['offline','offline / classroom']:[v]);if(modes.length)jobChoice('teachingMode','workModes',[...new Set(modes)]);}
    if(employmentType){where.push('LOWER('+jsonField('type')+')=?');args.push(clean(employmentType).toLowerCase());}
    if(qualification){where.push('LOWER('+jsonField('qualification')+') LIKE ?');args.push('%'+clean(qualification).toLowerCase()+'%');}
    if(salary){where.push('LOWER('+jsonField('salary')+') LIKE ?');args.push('%'+clean(salary).toLowerCase()+'%');}
    if(candidateExperience!==undefined&&candidateExperience!==''&&Number.isFinite(Number(candidateExperience))&&Number(candidateExperience)>=0){where.push('CAST(COALESCE(NULLIF('+jsonField('experience')+",''),'0') AS REAL)<=?");args.push(Number(candidateExperience));}
    for(const [key,value] of [['featured',featured],['urgent',urgent]])if(value==='true'||value===true){where.push("LOWER(CAST("+jsonField(key)+" AS TEXT)) IN ('true','1')");}
  }
  if (publicOnly && kind === 'job') {
    where.push(
      "status='published' AND (COALESCE(" +
        jsonField('expiry') +
        ",'')='' OR " +
        jsonField('expiry') +
        '>=?)',
    );
    args.push(todayIndia());
  }
  const lim = Math.min(200, Math.max(1, Number(limit) || 50));
  const offset = (Math.max(1, Math.floor(Number(page) || 1)) - 1) * lim;
  const clause = ' WHERE ' + where.join(' AND ');
  const order = kind==='job'&&publicOnly&&sort==='featured' ? "CASE WHEN LOWER(CAST("+jsonField('featured')+" AS TEXT)) IN ('true','1') THEN 0 ELSE 1 END, created_at DESC, id DESC" : kind==='job'&&publicOnly&&sort==='oldest'?'created_at ASC, id ASC':'created_at DESC, id DESC';
  const [result,counts] = await Promise.all([
    query('SELECT * FROM ic_records' + clause + ' ORDER BY '+order+' LIMIT ? OFFSET ?', [...args, lim, offset]),
    withTotal ? query('SELECT COUNT(*) AS n FROM ic_records' + clause, args) : Promise.resolve(null),
  ]);
  const rows=result.map(parse);
  return {rows,total:counts?Number(counts[0]?.n||0):rows.length};
}
// Admin-only callers: bounded batch reads preserve per-profile note/resume limits.
export async function adminProfileDetails(ids){
  const keys=[...new Set(ids.filter(Boolean))].slice(0,200),notesById=Object.fromEntries(keys.map(id=>[id,[]])),resumeById={};
  if(!keys.length)return {notesById,resumeById};
  const rows=await query(`SELECT * FROM (SELECT ic_records.*, ROW_NUMBER() OVER(PARTITION BY kind,related_id ORDER BY created_at DESC,id DESC) AS rank_no FROM ic_records WHERE deleted_at IS NULL AND kind IN ('note','resume') AND related_id IN (${keys.map(()=>'?').join(',')})) ranked WHERE (kind='note' AND rank_no<=20) OR (kind='resume' AND rank_no=1) ORDER BY rank_no`,keys);
  for(const row of rows.map(parse)){if(row.kind==='note')notesById[row.related_id].push(row);else resumeById[row.related_id]={id:row.id,filename:row.data.filename,ext:row.data.ext,scanStatus:row.data.scanStatus};}
  return {notesById,resumeById};
}
export async function adminProfileTitles(ids){
  const keys=[...new Set(ids.filter(Boolean))].slice(0,200);
  if(!keys.length)return {};
  const rows=await query(`SELECT id,title FROM ic_records WHERE kind='profile' AND deleted_at IS NULL AND id IN (${keys.map(()=>'?').join(',')})`,keys);
  return Object.fromEntries(rows.map(r=>[r.id,r.title]));
}
export const jobOpen = (r) =>
  r?.kind === 'job' &&
  r.status === 'published' &&
  !r.deleted_at &&
  (!r.data.expiry || r.data.expiry >= todayIndia());

export async function publicJobs(options = {}) {
  const result = await listRecords({ ...options, kind: 'job', publicOnly: true });
  return {
    ...result,
    rows: result.rows.map((r) => ({
      ...r,
      data: { ...r.data, institution: r.data.confidential ? '' : r.data.institution },
    })),
  };
}
export async function publicRecords(kind,limit=200) {
  if (kind === 'job') return (await publicJobs({ limit })).rows;
  const { rows } = await listRecords({ kind, status: 'published', limit, withTotal:false });
  if(kind==='testimonial')return rows.map(publicFeedbackRecord).filter(Boolean);
  return kind === 'job'
    ? rows
        .filter(jobOpen)
        .map((r) => ({
          ...r,
          data: { ...r.data, institution: r.data.confidential ? '' : r.data.institution },
        }))
    : rows;
}
export async function audit(actor, action, target) {
  await query('INSERT INTO ic_audit(id,actor,action,target,created_at) VALUES(?,?,?,?,?)', [
    randomUUID(),
    actor,
    action,
    target,
    new Date().toISOString(),
  ]);
}
export function validateData(kind, raw, definitions = fields) {
  const out = {};
  if(kind==='job'){
    const defs=definitions.job||fields.job;
    Object.assign(out,vacancySelections(raw,defs),vacancyLocation(raw),vacancySalary(raw));
    out.customSubjects=out.subjects.filter(x=>!(defs.find(f=>f.name==='subject')?.options||[]).includes(x));
    out.customCategories=out.categories.filter(x=>!jobOptions(defs.find(f=>f.name==='category')?.options,vacancyCategories).includes(x));
    out.selectionRounds=vacancyRounds(raw);
    out.eligibility=clean(raw.eligibility,2000);
    out.responsibilities=clean(raw.responsibilities,4000);
    const phone=Object.hasOwn(raw,'applicationWhatsapp')?raw.applicationWhatsapp:raw.contactWhatsapp;
    out.applicationWhatsapp=phone?normalizePhone(phone):'';
    if(phone&&!/^[6-9]\d{9}$/.test(out.applicationWhatsapp))throw Error('Enter a valid Indian WhatsApp number.');
    out.experiencePolicy=raw.experiencePolicy==='Any'?'Any':'Minimum';
    const modes=vacancyModes(raw),type=clean(raw.type);
    if(type&&!vacancyTypes.includes(type)&&raw.customEmploymentType!==true)throw Error('Invalid employment type.');
    out.workModes=modes;out.teachingMode=modes.join(', ');out.customTeachingModes=modes.filter(x=>!teachingModes.includes(x));out.type=type;out.customEmploymentType=Boolean(type&&!vacancyTypes.includes(type));
  }
  for (const field of definitions[kind] || []) {
    if(kind==='job'&&['category','subject','location','city','state','salary','salaryPeriod','teachingMode','type'].includes(field.name))continue;
    let value = kind==='job'&&field.name==='experience'&&out.experiencePolicy==='Any'?'0':raw[field.name];
    if (field.type === 'check') value = value === true || value === 'true' || value === 'on';
    else if (field.type === 'multi') {
      value = Array.isArray(value)
        ? [...new Set(value)].filter((v) => field.options.includes(v))
        : [];
      if (field.required && !value.length) throw new Error(field.label + ' is required.');
    } else {
      value = clean(value, field.type === 'textarea' ? 12000 : 500);
      if (field.required && !value) throw new Error(field.label + ' is required.');
      if (field.type === 'select' && value && !field.options.includes(value))
        throw new Error('Invalid ' + field.label);
      if (field.type === 'date' && value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10)!==value)) throw Error('Enter a valid date: '+field.label);
      if (field.type === 'time' && value && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw Error('Enter a valid time: '+field.label);
      if (field.type === 'datetime-local' && value && (!/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/.test(value) || !Number.isFinite(Date.parse(value)))) throw Error('Enter a valid date and time: '+field.label);
      if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        throw new Error('Invalid email address');
      if (field.type === 'tel' && value) {
        value = normalizePhone(value);
        if (!/^[6-9]\d{9}$/.test(value)) throw new Error('Enter a valid Indian mobile number.');
      }
      if (
        field.type === 'number' &&
        value &&
        (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 1000)
      )
        throw new Error('Invalid ' + field.label);
      if (field.type === 'url' && value) {
        const url = new URL(value);
        if (url.protocol !== 'https:') throw new Error('Use an HTTPS URL.');
        if (kind === 'group' && url.hostname !== 'chat.whatsapp.com')
          throw new Error('Use a WhatsApp group invitation URL.');
      }
    }
    out[field.name] = value;
  }
  if (kind === 'setting') {
    if (
      ![
        'whatsapp_number',
        'official_email',
        'official_phone',
        'office_address',
        'whatsapp_group_url',
      ].includes(out.key)
    )
      throw new Error(
        'Supported keys: whatsapp_number, official_email, official_phone, office_address, whatsapp_group_url',
      );
    if (out.key === 'official_email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.value))
      throw new Error('Enter a valid email.');
    if (
      ['whatsapp_number', 'official_phone'].includes(out.key) &&
      !/^\+?[0-9 ()-]{10,20}$/.test(out.value)
    )
      throw new Error('Enter a valid phone number including country code.');
    if (out.key === 'whatsapp_group_url') {
      const u = new URL(out.value);
      if (u.protocol !== 'https:' || u.hostname !== 'chat.whatsapp.com')
        throw new Error('Use an official WhatsApp group invite.');
    }
  }
  return out;
}
export async function createRecord(
  kind,
  { data, owner = null, related = null, unique = null, status, title, id },
  actor = 'public',
) {
  const now = new Date().toISOString(),
    rid =
      id ||
      (kind === 'profile'
        ? 'IC-FAC-' + randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()
        : randomUUID());
  await query(
    'INSERT INTO ic_records(id,kind,owner_id,related_id,unique_key,title,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)',
    [
      rid,
      kind,
      owner,
      related,
      unique,
      clean(title || data.title || data.name || data.institute || kind, 300),
      status || getStatuses(kind)[0],
      JSON.stringify(data),
      now,
      now,
    ],
  );
  await audit(actor, 'create:' + kind, rid);
  return getRecord(rid);
}
export async function updateRecord(id, { data, status, title, unique }, actor) {
  const r = await getRecord(id);
  if (!r) throw new Error('Record not found.');
  if (status && !getStatuses(r.kind).includes(status)) throw new Error('Invalid status');
  await query(
    'UPDATE ic_records SET title=?,status=?,data=?,unique_key=?,updated_at=? WHERE id=? AND deleted_at IS NULL',
    [
      title || r.title,
      status || r.status,
      JSON.stringify(data ?? r.data),
      unique ?? r.unique_key,
      new Date().toISOString(),
      id,
    ],
  );
  await audit(
    actor,
    status && status !== r.status
      ? 'status:' + r.kind + ':' + r.status + '→' + status
      : 'update:' + r.kind,
    id,
  );
  return getRecord(id);
}
export async function softDelete(id, actor) {
  const r = await getRecord(id);
  if (!r) throw new Error('Record not found.');
  await query('UPDATE ic_records SET deleted_at=?,updated_at=? WHERE id=?', [
    new Date().toISOString(),
    new Date().toISOString(),
    id,
  ]);
  await audit(actor, 'delete:' + r.kind, id);
}
export async function restore(id, actor) {
  const r = await getRecord(id, true);
  if (!r?.deleted_at) throw new Error('Deleted record not found.');
  await query('UPDATE ic_records SET deleted_at=NULL,updated_at=? WHERE id=?', [
    new Date().toISOString(),
    id,
  ]);
  await audit(actor, 'restore:' + r.kind, id);
}
export async function profileFor(owner) {
  return (await listRecords({ kind: 'profile', owner, limit: 1 })).rows[0] || null;
}
export async function countKinds() {
  return query(
    'SELECT kind,status,COUNT(*) AS count FROM ic_records WHERE deleted_at IS NULL GROUP BY kind,status ORDER BY kind,status',
  );
}
export async function rateLimit(key, max = 8) {
  const bucket = key + ':' + Math.floor(Date.now() / 60000);
  const rows = await query(
    'INSERT INTO ic_rate_limits(bucket,hits) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET hits=ic_rate_limits.hits+1 RETURNING hits',
    [bucket],
  );
  if (Number(rows[0]?.hits) > max)
    throw Object.assign(new Error('Too many requests. Please try again in a minute.'), {
      status: 429,
    });
}

// Aggregate only; no identifying placement information enters the public homepage.
export async function placementSummary(){
 // Older placement records store facultyId in JSON rather than related_id.
 const field=isLocal()?"json_extract(data,'$.facultyId')":"(CAST(data AS jsonb)->>'facultyId')";
 const [p]=await query("SELECT COUNT(DISTINCT "+field+") AS n FROM ic_records WHERE kind='placement' AND status='completed' AND deleted_at IS NULL");
 return Number(p?.n||0);
}
