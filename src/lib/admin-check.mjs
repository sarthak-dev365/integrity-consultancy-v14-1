import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {currentUser} from './auth.mjs';
export async function requireAdmin(){const u=await currentUser(await headers());if(!u)redirect('/admin/login');if(u.role!=='admin')redirect(u.role==='employer'?'/employer':'/faculty');return u;}
