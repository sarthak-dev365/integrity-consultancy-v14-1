// Optional faculty-only mode. Never call an unscanned file clean.
export const FAST_RESUME_MODE='fast-unscanned';
export function fastResumeEnabled(env=process.env){
 return env.FACULTY_RESUME_MODE===FAST_RESUME_MODE&&env.IC_MODE==='production'&&env.STORAGE_PROVIDER==='b2'&&env.MALWARE_SCAN_MODE==='local-queue';
}
export const isFastTicket=p=>p?.verification===FAST_RESUME_MODE;
export const isFastFormat=name=>typeof name==='string'&&/\.(pdf|docx)$/i.test(name);
export function assertFastConfig(env=process.env){
 if(env.FACULTY_RESUME_MODE&&env.FACULTY_RESUME_MODE!=='scanned'&&!fastResumeEnabled(env))throw Error('Invalid faculty resume mode; fast upload requires private B2 and local-queue for other documents.');
}
