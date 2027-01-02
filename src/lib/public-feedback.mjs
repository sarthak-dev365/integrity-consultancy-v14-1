// Only approved public display information belongs here, never interview notes or profile IDs.
const containsContact=text=>/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?91[\s-]?)?[6-9](?:[\s-]?\d){9}/.test(text);
const safePortrait=value=>typeof value==='string'&&/^\/api\/site-media\/[a-f0-9-]{36}$/.test(value);
export function assertFeedbackPublication(data,status){
 if(status!=='published')return;
 if(data.publicationConsent!==true)throw Error('Confirm the faculty member has approved public use of this exact feedback and display name.');
 const text=[data.person,data.title,data.body,data.facultyRole].join(' ');
 if(data.photo&&(!data.photoConsent||!safePortrait(data.photo)))throw Error('Use approved public Website Studio media and confirm portrait consent.');
 if(data.rating&&!['1','2','3','4','5'].includes(String(data.rating)))throw Error('Invalid feedback rating.');
 if(containsContact(text))throw Error('Remove phone numbers and email addresses from public feedback.');
}
export function publicFeedbackRecord(row){
 if(row?.kind!=='testimonial'||row.status!=='published'||row.deleted_at||!row.data)return null;
 // Legacy records used the already-approved testimonial workflow. Newly created/edited
 // records carry explicit consent; a false flag never appears publicly.
 if(Object.hasOwn(row.data,'publicationConsent')&&row.data.publicationConsent!==true)return null;
 const {person,body,description,summary,facultyRole,feedbackStage,rating,photo,photoConsent}=row.data;
 const quote=body||description||summary;
 if(typeof quote!=='string'||!quote.trim()||typeof person!=='string'||!person.trim())return null;
 if(containsContact([person,quote,row.title,facultyRole,feedbackStage].join(' ')))return null;
 return {id:row.id,kind:'testimonial',status:'published',title:row.title,data:{person,body:quote,facultyRole:typeof facultyRole==='string'?facultyRole:'',feedbackStage:typeof feedbackStage==='string'?feedbackStage:'',...(rating&&['1','2','3','4','5'].includes(String(rating))?{rating:Number(rating)}:{}),...(photoConsent===true&&safePortrait(photo)?{photo}:{})}};
}
