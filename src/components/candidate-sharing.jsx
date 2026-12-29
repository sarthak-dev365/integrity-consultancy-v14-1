'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {action,Feedback} from './forms';
export function ConsentButton({id,granted}){
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState(null);const router=useRouter();
 async function change(){if(!confirm(granted?'Revoke institution access to your professional summary?':'Allow the recruitment team to share your professional summary with an authorised hiring institution for this job?'))return;setBusy(true);try{await action('application-consent',{id,grant:!granted});setFeedback({message:'Consent updated.'});router.refresh();}catch(e){setFeedback({message:e.message,error:true});}finally{setBusy(false);}}
 return <><button className="btn outline sm" disabled={busy} onClick={change}>{granted?'Revoke sharing consent':'Allow profile sharing'}</button><Feedback {...feedback}/></>;
}
export function EmployerDecision({id}){
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState(null);const router=useRouter();
 async function submit(e){e.preventDefault();const d=new FormData(e.currentTarget);setBusy(true);try{await action('employer-review',{id,decision:d.get('decision'),note:d.get('note')});setFeedback({message:'Recruitment team can review your response.'});router.refresh();}catch(e){setFeedback({message:e.message,error:true});}finally{setBusy(false);}}
 return <form className="form-stack" onSubmit={submit}><label>Decision<select name="decision"><option value="interview-requested">Request interview / demo</option><option value="declined">Decline candidate</option></select></label><label>Note for recruitment team<textarea name="note" maxLength={1000}/></label><button className="btn navy sm" disabled={busy}>Submit review</button><Feedback {...feedback}/></form>;
}
