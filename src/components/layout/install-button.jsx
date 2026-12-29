'use client';
import { useEffect,useRef,useState } from 'react';
import { Download,Check,Info,X } from 'lucide-react';
export default function InstallButton({label}){
 const prompt=useRef(null),dialog=useRef(null),[message,setMessage]=useState(''),[installed,setInstalled]=useState(false);
 useEffect(()=>{
  if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  const handler=e=>{e.preventDefault();prompt.current=e;};
  const done=()=>{setInstalled(true);dialog.current?.close();};
  const media=window.matchMedia('(display-mode: standalone)');
  const check=()=>setInstalled(media.matches||navigator.standalone===true);
  const id=requestAnimationFrame(check);media.addEventListener('change',check);
  window.addEventListener('beforeinstallprompt',handler);window.addEventListener('appinstalled',done);
  return()=>{cancelAnimationFrame(id);media.removeEventListener('change',check);window.removeEventListener('beforeinstallprompt',handler);window.removeEventListener('appinstalled',done);};
 },[]);
 async function install(){
  if(installed)return;
  if(prompt.current){
   try{await prompt.current.prompt();const result=await prompt.current.userChoice;prompt.current=null;if(result.outcome==='accepted')return;setMessage('Installation was cancelled.');}
   catch{setMessage('Your browser could not open the installation prompt.');}
  }else setMessage('');
  dialog.current?.showModal();
 }
 return <div className="install-area"><button className="btn install-app-button sm" type="button" onClick={install} disabled={installed}>{installed?<Check size={16}/>:<Download size={16}/>}<span>{installed?'Installed':label}</span></button><dialog className="install-dialog" ref={dialog}><div className="install-dialog-heading"><Info size={21}/><h2>{label}</h2><button type="button" aria-label="Close install instructions" onClick={()=>dialog.current?.close()}><X size={20}/></button></div>{message&&<p role="status">{message}</p>}<p>Install from a supported browser to open the workspace directly from your device.</p><ul><li><strong>Chrome or Edge:</strong> choose Install app from the browser menu.</li><li><strong>iPhone or iPad:</strong> use Share → Add to Home Screen.</li></ul><p className="small">Installation requires HTTPS or localhost and browser support.</p><button type="button" className="btn navy sm" onClick={()=>dialog.current?.close()}>Done</button></dialog></div>;
}
