'use client';
import {TalentUpload} from './talent-library';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Upload, CheckCircle2, AlertCircle, Bookmark, LogOut, Eye, EyeOff } from 'lucide-react';
import { createAuthClient } from 'better-auth/react';
const auth = createAuthClient();
export async function action(name, data) {
  const body = data instanceof FormData ? data : JSON.stringify(data);
  const res = await fetch('/api/actions?action=' + encodeURIComponent(name), {
    method: 'POST',
    headers: data instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    body,
  });
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Request failed.');
  return result;
}
export function Feedback({ message, error }) {
  return message ? (
    <div className={'feedback ' + (error ? 'error' : 'success')} role={error ? 'alert' : 'status'}>
      {error ? <AlertCircle size={19} /> : <CheckCircle2 size={19} />}
      <span>{message}</span>
    </div>
  ) : null;
}
export function Fields({ fields, initial = {} }) {
  const initialSelections = Object.fromEntries(fields.filter((f) => f.type === 'multi').map((f) => {
    const value = initial[f.name];
    return [f.name, Array.isArray(value) ? value : value ? [value] : []];
  }));
  const [selections, setSelections] = useState(initialSelections);
  return (
    <div className="field-grid">
      {fields.map((f) => {
        if (f.type === 'conditional-text' && !selections[f.name === 'otherSubject' ? 'subject' : 'category']?.includes('Other')) return null;
        const initialValue = f.type === 'multi'
          ? (Array.isArray(initial[f.name]) ? initial[f.name] : initial[f.name] ? [initial[f.name]] : [])
          : initial[f.name] || '';
        const options = f.type === 'multi'
          ? [...new Set([...(f.options || []), ...initialValue.filter((value) => !(f.options || []).includes(value))])]
          : f.options || [];
        return (
          <div
            key={f.name}
            className={['textarea', 'multi', 'conditional-text'].includes(f.type) ? 'field wide' : 'field'}
          >
            {f.type === 'check' ? (
              <label className="check">
                <input type="checkbox" name={f.name} defaultChecked={Boolean(initial[f.name])} />
                {f.label}
              </label>
            ) : (
              <label>
                {f.label}
                {f.required && <span className="required"> *</span>}
                {f.type === 'textarea' ? (
                  <textarea name={f.name} required={f.required} defaultValue={initialValue} rows={4} />
                ) : f.type === 'select' ? (
                  <select name={f.name} required={f.required} defaultValue={initialValue}>
                    <option value="">Select {f.label.toLowerCase()}</option>
                    {f.options.map((v) => <option key={v}>{v}</option>)}
                  </select>
                ) : f.type === 'multi' ? (
                  <div className="choices">
                    {options.map((v) => (
                      <label className="check choice" key={v}>
                        <input
                          type="checkbox"
                          name={f.name}
                          value={v}
                          defaultChecked={initialValue.includes(v)}
                          onChange={(e) => setSelections((current) => ({
                            ...current,
                            [f.name]: e.target.checked
                              ? [...(current[f.name] || []), v]
                              : (current[f.name] || []).filter((item) => item !== v),
                          }))}
                        />
                        {v}
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    type={f.type === 'conditional-text' ? 'text' : f.type}
                    name={f.name}
                    required={f.required}
                    defaultValue={initialValue}
                    min={f.type === 'number' ? 0 : undefined}
                    placeholder={f.type === 'conditional-text' ? 'Enter your subject or category' : undefined}
                  />
                )}
              </label>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function readFields(form, fields) {
  const fd = new FormData(form);
  return Object.fromEntries(
    fields.map((f) => [
      f.name,
      f.type === 'check'
        ? fd.has(f.name)
        : f.type === 'multi'
          ? fd.getAll(f.name)
          : fd.get(f.name) || '',
    ]),
  );
}
export function RecordForm({
  fields,
  initial,
  operation,
  label = 'Submit',
  consent = false,
  after,
  adminKind,
  statusOptions,
  initialStatus,
  id,
}) {
  const [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(null);
  const router = useRouter();
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const form = e.currentTarget;
    try {
      let data = readFields(form, fields);
      const fd = new FormData(form);
      if (consent) data.consent = fd.has('consent');
      data.website = fd.get('website') || '';
      if (adminKind) data = { kind: adminKind, id, data, status: fd.get('status') };
      await action(operation, data);
      setFeedback({ message: operation==='consultation'?'Request received. Our team will confirm your appointment separately.':'Saved successfully.' });
      if (['contact','hiring','consultation'].includes(operation)) form.reset();
      router.refresh();
      if (after) after();
    } catch (e) {
      setFeedback({ message: e.message, error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      <Fields fields={fields} initial={initial} />
      {statusOptions && (
        <label>
          Status
          <select name="status" defaultValue={initialStatus || statusOptions[0]}>
            {statusOptions.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      )}
      <input
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="honeypot"
        aria-hidden="true"
      />
      {consent && (
        <label className="check consent">
          <input name="consent" type="checkbox" required /> I agree to the{' '}
          <Link href="/privacy-policy" target="_blank">
            privacy policy
          </Link>{' '}
          and consent to processing my information for recruitment purposes.
        </label>
      )}
      <Feedback {...feedback} />
      <button className="btn orange" type="submit" disabled={busy}>
        {busy ? 'Please wait…' : label}
        <ArrowRight size={18} />
      </button>
    </form>
  );
}
export function AuthForm({ mode,labels={},submitLabel }) {
  const router = useRouter();
  const [passwordVisible,setPasswordVisible]=useState(false);
  const [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(null);
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setFeedback(null);
    setPasswordVisible(false);
    try {
      let r;
      const email = String(data.get('email') || '')
        .trim()
        .toLowerCase();
      const password = String(data.get('password') || '');
      if (mode === 'register') {
        r = await auth.signUp.email({ name: String(data.get('name')), email, password });
      } else if (mode === 'forgot') {
        r = await auth.requestPasswordReset({
          email,
          redirectTo: window.location.origin + '/reset-password',
        });
      } else if (mode === 'reset') {
        r = await auth.resetPassword({
          newPassword: password,
          token: new URLSearchParams(window.location.search).get('token') || '',
        });
      } else r = await auth.signIn.email({ email, password });
      if (r?.error) throw new Error(r.error.message || 'Unable to complete request');
      if(mode==='register'&&!r?.data?.token){setFeedback({message:'Check your email for a verification link before signing in.'});return;}
      if (mode === 'forgot') {
        setFeedback({
          message: 'If the account exists and email is configured, a reset link will be sent.',
        });
      } else if (mode === 'reset') {
        setFeedback({ message: 'Password reset. You can now sign in.' });
        router.push('/login');
      } else {
        router.push(mode === 'admin' ? '/admin' : mode === 'employer' ? '/employer' : mode==='login'&&new URLSearchParams(window.location.search).get('next')==='feedback'?'/faculty/feedback':'/faculty');
        router.refresh();
      }
    } catch (e) {
      setFeedback({ message: e.message, error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      {mode === 'register' && (
        <label>
          {labels.name||"Full name"}
          <input name="name" required autoComplete="name" placeholder="Your full name" />
        </label>
      )}
      {mode !== 'reset' && (
        <label>
          {labels.email||"Email address"}
          <input
            name="email"
            required
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
          />
        </label>
      )}
      {mode !== 'forgot' && (
        <div className="password-field">
          <label htmlFor={'ic-password-'+mode}>{labels.password||(mode === 'reset' ? 'New password' : 'Password')}</label>
          <div className="password-input-wrap">
            <input id={'ic-password-'+mode} name="password" required
              type={passwordVisible?'text':'password'}
              minLength={['register','reset'].includes(mode)?12:undefined} maxLength={128}
              autoComplete={['register','reset'].includes(mode)?'new-password':'current-password'}
              placeholder={['register','reset'].includes(mode)?'At least 12 characters':'Enter your password'}/>
            <button type="button" className="password-toggle" aria-label={passwordVisible?'Hide password':'Show password'} aria-pressed={passwordVisible} onClick={()=>setPasswordVisible(v=>!v)}>{passwordVisible?<EyeOff size={20}/>:<Eye size={20}/>}</button>
          </div>
        </div>
      )}
      {mode === 'register' && (
        <label className="check">
          <input type="checkbox" required /> I agree to the{' '}
          <Link href="/terms-and-conditions">terms</Link> and{' '}
          <Link href="/privacy-policy">privacy policy</Link>.
        </label>
      )}
      {['login', 'admin'].includes(mode) && (
        <Link className="text-link" href="/forgot-password">
          Forgot password?
        </Link>
      )}
      <Feedback {...feedback} />
      <button className="btn orange full" disabled={busy}>
        {busy
          ? 'Please wait…'
          : submitLabel || {
              register: 'Create faculty account',
              forgot: 'Send reset link',
              reset: 'Set new password',
              admin: 'Sign in securely',
              login: 'Sign in',
            }[mode]}
        <ArrowRight size={18} />
      </button>
    </form>
  );
}
export function ActionButtons({ id }) {
  const [feedback, setFeedback] = useState(null),
    [busy, setBusy] = useState(false),[shareConsent,setShareConsent]=useState(false);
  async function run(name) {
    setBusy(true);
    try {
      const r = await action(name, { id, shareConsent });
      setFeedback({
        message:
          name === 'apply'
            ? 'Application submitted.'
            : r.saved
              ? 'Job saved.'
              : 'Job removed from saved jobs.',
      });
    } catch (e) {
      setFeedback({ message: e.message, error: true });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="form-stack">
      <label className="check"><input type="checkbox" checked={shareConsent} onChange={e=>setShareConsent(e.target.checked)}/> I consent to sharing my professional summary with the hiring institution for this role. My contact details and documents will remain private.</label>
      <button onClick={() => run('apply')} disabled={busy} className="btn orange full">
        Apply for this role <ArrowRight size={18} />
      </button>
      <button onClick={() => run('save')} disabled={busy} className="btn outline full">
        <Bookmark size={18} /> Save / unsave job
      </button>
      <Feedback {...feedback} />
    </div>
  );
}
export function ResumeForm({local=true,fast=false}) {return <TalentUpload local={local} faculty fast={fast}/>;}
export function Logout() {
  const router = useRouter();
  return (
    <button
      className="btn outline sm"
      onClick={async () => {
        await auth.signOut();
        router.push('/');
        router.refresh();
      }}
    >
      <LogOut size={16} /> Sign out
    </button>
  );
}
export function AccountForm({ isFaculty }) {
  const [feedback, setFeedback] = useState(null),
    [busy, setBusy] = useState(false);
  return (
    <div className="form-stack">
      <form
        className="form-stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const d = new FormData(e.currentTarget);
          try {
            const r = await auth.changePassword({
              currentPassword: String(d.get('current')),
              newPassword: String(d.get('password')),
              revokeOtherSessions: true,
            });
            if (r.error) throw new Error(r.error.message);
            setFeedback({ message: 'Password updated.' });
          } catch (e) {
            setFeedback({ message: e.message, error: true });
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Current password
          <input type="password" name="current" required autoComplete="current-password" />
        </label>
        <label>
          New password
          <input
            type="password"
            name="password"
            minLength={12}
            required
            autoComplete="new-password"
          />
        </label>
        <button className="btn navy" disabled={busy}>
          Change password
        </button>
      </form>
      <Feedback {...feedback} />
      {isFaculty && (
        <button
          className="btn danger"
          onClick={async () => {
            if (!confirm('Request account deletion? Recruitment staff will review this request.'))
              return;
            try {
              await action('deletion-request', {});
              setFeedback({ message: 'Deletion request submitted.' });
            } catch (e) {
              setFeedback({ message: e.message, error: true });
            }
          }}
        >
          Request account deletion
        </button>
      )}
    </div>
  );
}
