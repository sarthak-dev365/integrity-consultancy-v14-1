import { createHash } from 'node:crypto';
import { query,isLocal } from './db.mjs';
export function todayIndia(now=new Date()){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
}
/* Public aggregate only; never return draft/private records or admin metadata. */
export async function liveJobRevision(){
 const expiry=isLocal()?"json_extract(data,'$.expiry')":"(CAST(data AS jsonb)->>'expiry')";
 const [row]=await query("SELECT COUNT(*) AS n, MAX(updated_at) AS latest FROM ic_records WHERE kind='job' AND status='published' AND deleted_at IS NULL AND (COALESCE("+expiry+",'')='' OR "+expiry+">=?)",[todayIndia()]);
 const total=Number(row?.n||0);
 return {total,revision:createHash('sha256').update(JSON.stringify([total,row?.latest||''])).digest('hex').slice(0,24)};
}
