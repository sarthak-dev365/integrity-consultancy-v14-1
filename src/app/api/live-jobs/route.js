import {liveJobRevision} from '@/lib/live-jobs.mjs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store, max-age=0','X-Robots-Tag':'noindex'};
export async function GET(){
 try{return Response.json(await liveJobRevision(),{headers});}
 catch{return Response.json({error:'Vacancy updates temporarily unavailable.'},{status:503,headers});}
}
