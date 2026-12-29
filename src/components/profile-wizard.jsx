'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {Fields,readFields,action,Feedback} from './forms';
const groups=[['Personal details',['name','mobile','whatsapp','alternateMobile','city']],['Teaching expertise',['category','subjects','qualification','experience','organization','bio']],['Career preferences',['currentSalary','salary','notice','relocate','locations','availability','demo']]];
export default function ProfileWizard({fields,initial}){
 const [step,setStep]=useState(0),[draft,setDraft]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const router=useRouter(),group=groups[step],shown=fields.filter(f=>group[1].includes(f.name));
 async function submit(e){e.preventDefault();const form=e.currentTarget,values=readFields(form,shown);if(shown.some(f=>f.required&&f.type==='multi'&&!values[f.name]?.length)){setError('Choose at least one required option.');return;}const next={...draft,...values};setDraft(next);setError('');if(step<groups.length-1){setStep(step+1);return;}setBusy(true);try{await action('profile',{...next,consent:new FormData(form).has('consent')});router.push('/faculty/resume');router.refresh();}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <><ol className="profile-steps">{groups.map(([name],i)=><li key={name} aria-current={i===step?'step':undefined} className={i<=step?'current':''}><span>{i+1}</span>{name}</li>)}</ol><h2>{group[0]}</h2><p>Step {step+1} of {groups.length}. Your profile is saved on the final step.</p><form className="form-stack" onSubmit={submit} key={step}><Fields fields={shown} initial={draft}/>{step===groups.length-1&&<label className="check consent"><input type="checkbox" name="consent" required/> I consent to recruitment processing as described in the <Link href="/privacy-policy" target="_blank">privacy policy</Link>.</label>}<Feedback message={error} error/><div className="button-row">{step>0&&<button type="button" className="btn outline" disabled={busy} onClick={()=>{setStep(step-1);setError('');}}>Back</button>}<button className="btn orange" disabled={busy}>{busy?'Saving…':step===groups.length-1?'Save profile and continue to resume':'Continue'}</button></div></form></>;
}
