import { getAuth } from '@/lib/auth.mjs';
export const runtime = 'nodejs';
export async function GET(request) {
  return getAuth().handler(request);
}
export async function POST(request) {
  if(process.env.IC_DEPLOYMENT==="admin"&&new URL(request.url).pathname.endsWith("/sign-up/email"))return Response.json({error:"Registration unavailable."},{status:403});
  return getAuth().handler(request);
}
