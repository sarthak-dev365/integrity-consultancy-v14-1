import { betterAuth } from 'better-auth';
import { getPool } from './db.mjs';
import nodemailer from 'nodemailer';

let instance;
export function getAuth() {
  if (instance) return instance;
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('Set AUTH_SECRET (at least 32 characters) or run npm run setup.');
  const baseURL = process.env.APP_URL;
  if (!baseURL) throw new Error('APP_URL required');
  if (
    !baseURL.startsWith('https://') &&
    !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(baseURL)
  )
    throw new Error('HTTPS APP_URL required outside localhost.');
  instance = betterAuth({
    appName: 'Integrity Consultancy',
    baseURL,
    secret,
    database: getPool(),
    emailVerification: {
      sendOnSignUp: process.env.REQUIRE_EMAIL_VERIFICATION==='true',
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({user,url})=>{if(!process.env.SMTP_URL||!process.env.EMAIL_FROM)throw Error('Transactional email is not configured');await nodemailer.createTransport(process.env.SMTP_URL).sendMail({from:process.env.EMAIL_FROM,to:user.email,subject:'Verify your Integrity Consultancy email',text:'Verify your email using this link: '+url});},
    },
    emailAndPassword: {
      requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION==='true',
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      autoSignIn: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        if (!process.env.SMTP_URL || !process.env.EMAIL_FROM)
          throw new Error('Transactional email is not configured');
        const mail = nodemailer.createTransport(process.env.SMTP_URL);
        await mail.sendMail({
          from: process.env.EMAIL_FROM,
          to: user.email,
          subject: 'Reset your Integrity Consultancy password',
          text: `Reset your password using this link: ${url}\nIf you did not request this, ignore this email.`,
        });
      },
    },
    user: {
      additionalFields: {
        role: { type: 'string', required: false, defaultValue: 'faculty', input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, window: 60, max: 30, storage: 'database' },
    advanced: { useSecureCookies: baseURL.startsWith('https://') },
  });
  return instance;
}
export async function currentUser(headers) {
  const session = await getAuth().api.getSession({ headers });
  const user=session?.user||null;
  if(user&&process.env.IC_DEPLOYMENT==='public'&&user.role==='admin')return null;
  if(user&&process.env.IC_DEPLOYMENT==='admin'&&user.role!=='admin')return null;
  return user;
}
