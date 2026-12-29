import {createHash,randomUUID} from 'node:crypto';
import {mkdir,writeFile,readFile,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {isLocal} from './db.mjs';
import {scan} from './storage.mjs';
import {fetchObject,deleteObject,isObjectProvider} from './object-storage.mjs';
export const MAX_VIDEO=50*1024*1024;
export const validateVideo=(name,bytes,mime)=>{
 if(bytes.length<16||bytes.length>MAX_VIDEO)throw Error('Choose a video up to 50 MiB.');
 const ext=String(name).split('.').at(-1).toLowerCase();
 const mp4=ext==='mp4'&&bytes.subarray(4,8).toString()==='ftyp'&&(!mime||['video/mp4','application/octet-stream'].includes(mime));
 const webm=ext==='webm'&&bytes.subarray(0,4).toString('hex')==='1a45dfa3'&&(!mime||['video/webm','application/octet-stream'].includes(mime));
 if(!mp4&&!webm)throw Error('Upload an MP4 or WebM video.');
 return {ext,type:mp4?'video/mp4':'video/webm'};
};
const dir=()=>resolve('.private/demo-videos');
const path=id=>{if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid video ID');return resolve(dir(),id);};
export async function storeVideo(name,bytes,mime){
 const {ext,type}=validateVideo(name,bytes,mime),scanStatus=await scan(bytes);
 const id=randomUUID(),local=isLocal()&&process.env.STORAGE_PROVIDER==='local-dev';
 const storageId=local?id:'clean/'+id;
 if(local){await mkdir(dir(),{recursive:true});await writeFile(path(id),bytes,{flag:'wx'});}
 else {if(!isObjectProvider(process.env.STORAGE_PROVIDER))throw Error('Private object storage is required.');await fetchObject('PUT',storageId,{body:bytes,type,size:bytes.length});}
 return {filename:String(name).replace(/[\x00-\x1f/\\]/g,'_').slice(0,180),size:bytes.length,type,ext,provider:local?'local-dev':process.env.STORAGE_PROVIDER,storageId,scanStatus,sha256:createHash('sha256').update(bytes).digest('hex')};
}
export async function localVideo(meta){if(!isLocal()||meta.provider!=='local-dev')throw Error('Local video unavailable');const bytes=await readFile(path(meta.storageId));if(createHash('sha256').update(bytes).digest('hex')!==meta.sha256)throw Error('Video integrity check failed');return bytes;}
export async function deleteVideo(meta){if(meta.provider==='local-dev'){if(!isLocal())throw Error('Local video unavailable');await unlink(path(meta.storageId));}else if(isObjectProvider(meta.provider))await deleteObject(meta.storageId,{provider:meta.provider});}
