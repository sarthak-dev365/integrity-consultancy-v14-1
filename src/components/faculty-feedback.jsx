'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {action,Feedback} from './forms';
export default function FacultyFeedback({rows}){
 const router=useRouter(),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(null);
 async function submit(e){
  e.preventDefault();const form=e.currentTarget,fd=new FormData(form);
  setBusy(true);setFeedback(null);
  try{await action('faculty-feedback',{person:fd.get('person'),facultyRole:fd.get('facultyRole'),feedbackStage:fd.get('feedbackStage'),body:fd.get('body'),rating:fd.get('rating'),publicationConsent:fd.has('publicationConsent')});form.reset();setFeedback({message:'Feedback submitted for administrator review. It is not public yet.'});router.refresh();}
  catch(e){setFeedback({error:true,message:e.message});}finally{setBusy(false);}
 }
 async function withdraw(id){
  if(!window.confirm('Withdraw permission to display this feedback publicly?'))return;
  setBusy(true);setFeedback(null);
  try{await action('faculty-feedback-withdraw',{id});setFeedback({message:'Feedback withdrawn.'});router.refresh();}catch(e){setFeedback({error:true,message:e.message});}finally{setBusy(false);}
 }
 return <div className="faculty-feedback-workspace"><section className="panel"><h2>Submit feedback</h2><p>Use a first name or initials if you prefer. Do not include contact details, confidential interview notes or information about other people.</p>
 <form className="form-stack" onSubmit={submit}><div className="field-grid">
 <label>Public display name<input required name="person" maxLength={100} placeholder="First name or initials"/></label>
 <label>Faculty role / subject (optional)<input name="facultyRole" maxLength={100} placeholder="e.g. Physics faculty"/></label>
 <label className="wide">Feedback about<select name="feedbackStage" required defaultValue=""><option value="">Select experience</option>{['Interview experience','Selected for role','Joined institution','Recruitment experience','Other'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label className="wide">Your rating<select name="rating" required defaultValue=""><option value="">Choose rating</option>{[5,4,3,2,1].map(x=><option value={x} key={x}>{x} out of 5 stars</option>)}</select></label>
 <label className="wide">Your feedback<textarea required name="body" minLength={15} maxLength={1500} rows={5} placeholder="Tell us about your experience…"/></label></div>
 <label className="check consent"><input type="checkbox" name="publicationConsent" required/>I approve public display of this exact feedback and display name after administrator review.</label>
 <button className="btn orange" type="submit" disabled={busy}>{busy?'Please wait…':'Submit for review'}</button></form>
 <Feedback {...feedback}/></section><section className="panel"><h2>Your submissions</h2>{rows.length?<div className="form-stack">{rows.map(r=><article key={r.id} className="faculty-feedback-entry"><strong>{r.data.feedbackStage||r.title}</strong><p>{r.data.body}</p><p className="muted">{r.status==='draft'?'Awaiting review':r.status==='published'?'Published':'Withdrawn / archived'}</p>{r.status!=='archived'&&<button className="btn outline sm" disabled={busy} onClick={()=>withdraw(r.id)}>Withdraw permission</button>}</article>)}</div>:<p>No feedback submitted yet.</p>}</section></div>;
}
