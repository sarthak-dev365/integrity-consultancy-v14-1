'use client';
import {PencilLine} from 'lucide-react';
export default function PreviewEditLink({tab,section,label,page}){
 const params=new URLSearchParams({tab,...(section?{section}:{}),...(page?{page}:{})});
 return <a className="ic13-preview-edit" href={'/admin/studio?'+params} onClick={e=>{if(window.parent!==window){e.preventDefault();window.parent.postMessage({type:'ic-studio-edit',tab,section,page},window.location.origin);}}}><PencilLine size={14}/>{label}</a>;
}
