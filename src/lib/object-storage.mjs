import { createHash, createHmac } from 'node:crypto';
import { signR2, r2Fetch, readBounded } from './r2.mjs';
export { readBounded };

export const isObjectProvider = provider => provider === 'r2' || provider === 'b2';
const objectKey = key => {
  if (!/^(incoming|clean|unscanned)\/[a-f0-9-]{36}$/.test(key || '')) throw Error('Invalid object key.');
  return key;
};
const enc = value => encodeURIComponent(String(value)).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const hash = value => createHash('sha256').update(value).digest('hex');
const hmac = (key, value) => createHmac('sha256', key).update(value).digest();
const required = {
  r2: ['R2_ACCOUNT_ID','R2_BUCKET','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY'],
  b2: ['B2_BUCKET','B2_REGION','B2_ENDPOINT','B2_ACCESS_KEY_ID','B2_SECRET_ACCESS_KEY'],
};
export function storageVariables(provider) { return Object.hasOwn(required,provider) ? required[provider] : []; }

function b2Config(config) {
  const { B2_BUCKET:bucket, B2_REGION:region, B2_ENDPOINT:endpoint, B2_ACCESS_KEY_ID:access, B2_SECRET_ACCESS_KEY:secret } = config;
  const host = 's3.' + region + '.backblazeb2.com';
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket || '') ||
      !/^[a-z]{2}-[a-z]+-\d{3}$/.test(region || '') ||
      endpoint !== 'https://' + host || !access || !secret)
    throw Error('B2 private storage configuration incomplete or invalid.');
  return { bucket, region, host, access, secret };
}
export function validateObjectConfiguration(provider, config=process.env) {
  if (!isObjectProvider(provider)) throw Error('Private object storage is not configured.');
  if (provider==='b2') b2Config(config);
  else signR2('GET','clean/00000000-0000-0000-0000-000000000000',{config});
}
// B2 S3 SigV4 uses the actual B2 region rather than R2's "auto".
// Bucket-level requests are internal only, scoped to a validated exact object prefix.
function signB2Request(method, key, {ttl=120,type,size,now=new Date(),config=process.env,query={},list=false,disposition,cacheControl}={}) {
  const { bucket,region,host,access,secret }=b2Config(config);
  if (!['GET','PUT','DELETE'].includes(method)) throw Error('Invalid object operation.');
  const path='/' + enc(bucket) + '/' + (list ? '' : objectKey(key).split('/').map(enc).join('/'));
  const date=now.toISOString().replace(/[:-]|\.\d{3}/g,''),day=date.slice(0,8),scope=day+'/'+region+'/s3/aws4_request';
  const headers={host};
  if(type) {
    if (!/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(type)) throw Error('Invalid content type.');
    headers['content-type']=type;
  }
  if(size!==undefined) {
    if(!Number.isSafeInteger(size)||size<0) throw Error('Invalid content length.');
    headers['content-length']=String(size);
  }
  if(disposition!==undefined){
    if(method!=='PUT'||typeof disposition!=='string'||disposition.length>2048||/[^\x20-\x7e]/.test(disposition))throw Error('Invalid content disposition.');
    headers['content-disposition']=disposition;
  }
  if(cacheControl!==undefined){
    if(method!=='PUT'||cacheControl!=='private, no-store')throw Error('Invalid cache control.');
    headers['cache-control']=cacheControl;
  }
  const names=Object.keys(headers).sort(),signed=names.join(';');
  const params={...query,'X-Amz-Algorithm':'AWS4-HMAC-SHA256','X-Amz-Credential':access+'/'+scope,'X-Amz-Date':date,'X-Amz-Expires':String(Math.min(900,Math.max(1,ttl))),'X-Amz-SignedHeaders':signed};
  const q=Object.keys(params).sort().map(k=>enc(k)+'='+enc(params[k])).join('&');
  const canonical=[method,path,q,names.map(k=>k+':'+headers[k]+'\n').join(''),signed,'UNSIGNED-PAYLOAD'].join('\n');
  const signature=hmac(hmac(hmac(hmac('AWS4'+secret,day),region),'s3'),'aws4_request');
  const sig=hmac(signature,['AWS4-HMAC-SHA256',date,scope,hash(canonical)].join('\n')).toString('hex');
  return 'https://'+host+path+'?'+q+'&X-Amz-Signature='+sig;
}
export function signObject(method,key,{provider=process.env.STORAGE_PROVIDER,config=process.env,ttl,type,size,now,disposition,cacheControl}={}) {
  if(provider==='r2') return signR2(method,key,{config,ttl,type,size,now});
  if(provider==='b2' && ['GET','PUT'].includes(method)) return signB2Request(method,key,{config,ttl,type,size,now,disposition,cacheControl});
  throw Error('Private object storage operation is not configured.');
}
async function b2Request(url,method,{body,type,size,allow404=false,signal,disposition,cacheControl}={}) {
  let response;
  try {
    response=await fetch(url,{method,body,headers:{...(type?{'Content-Type':type}:{}),...(size!==undefined?{'Content-Length':String(size)}:{}),...(disposition?{'Content-Disposition':disposition}:{}),...(cacheControl?{'Cache-Control':cacheControl}:{})},cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(50000)]):AbortSignal.timeout(50000)});
  } catch { throw Error('B2 private object storage network request failed.'); }
  if(!response.ok && !(allow404 && response.status===404)) throw Error('B2 private object storage request failed ('+response.status+').');
  return response;
}
export function validB2Version(version){return typeof version==='string'&&version.length>0&&version.length<=512&&!/[\x00-\x20\x7f]/.test(version);}
export function signedCleanB2Get(key,version,{config=process.env,type,ttl=120}={}){
  if(!key?.startsWith('clean/')||!validB2Version(version))throw Error('Verified B2 object version required.');
  if(type!==undefined&&!['application/pdf','application/octet-stream','video/mp4','video/webm'].includes(type))throw Error('Invalid download content type.');
  return signB2Request('GET',key,{config,ttl,query:{versionId:version,'response-cache-control':'private, no-store',...(type?{'response-content-type':type}:{})}});
}
export function signedUnscannedB2Get(key,version,{config=process.env,ttl=120}={}){
  if(!key?.startsWith('unscanned/')||!validB2Version(version))throw Error('Unscanned B2 object version required.');
  return signB2Request('GET',key,{config,ttl,query:{versionId:version,'response-cache-control':'private, no-store','response-content-type':'application/octet-stream'}});
}
export async function fetchObject(method,key,{provider=process.env.STORAGE_PROVIDER,body,type,size,config=process.env,version,disposition,cacheControl}={}) {
  if(!['GET','PUT'].includes(method)) throw Error('Use explicit object cleanup for deletion.');
  if(provider==='r2') return r2Fetch(method,key,{body,type,size});
  if(provider==='b2'){
    if(version!==undefined&&method!=='GET')throw Error('Version is only permitted for GET.');
    const url=version===undefined?signObject(method,key,{provider,config,type,size,disposition,cacheControl}):key.startsWith('unscanned/')?signedUnscannedB2Get(key,version,{config}):signedCleanB2Get(key,version,{config});
    return b2Request(url,method,{body,type,size,disposition,cacheControl});
  }
  throw Error('Private object storage is not configured.');
}
const xmlText = value => value.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);/g, v=>{
  const entities={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};
  return entities[v] ?? String.fromCodePoint(v.startsWith('&#x')?parseInt(v.slice(3,-1),16):Number(v.slice(2,-1)));
});
function xmlField(xml, field) {
  const value=new RegExp('<'+field+'>([^<]*)</'+field+'>').exec(xml)?.[1];
  return value===undefined?undefined:xmlText(value);
}
// Only parse the narrow S3 ListObjectVersions result; no XML entities or external resources.
export function parseB2Versions(xml,key) {
  objectKey(key);
  if (!/<ListVersionsResult(?:\s[^>]*)?>/.test(xml) || !/<\/ListVersionsResult>/.test(xml) || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error('Invalid B2 version listing.');
  const truncated=xmlField(xml,'IsTruncated');
  if(!['true','false'].includes(truncated)) throw Error('Invalid B2 version list state.');
  const versions=[];
  const entries=[...xml.matchAll(/<(Version|DeleteMarker)>([\s\S]*?)<\/\1>/g)];
  if(entries.length!==(xml.match(/<(?:Version|DeleteMarker)(?:\s|>)/g)||[]).length || /<(?:\w+:)(?:Version|DeleteMarker)(?:\s|>)/.test(xml)) throw Error('Unsupported B2 version listing.');
  for(const m of entries) {
    const name=xmlField(m[2],'Key'),id=xmlField(m[2],'VersionId');
    if(name===undefined||!id||id.length>512||/[\x00-\x20\x7f]/.test(id)) throw Error('Invalid B2 object version.');
    if(name===key) versions.push(id);
  }
  return {versions:[...new Set(versions)],truncated:truncated==='true'};
}
export async function listB2ObjectVersions(key,{config=process.env,signal}={}) {
  objectKey(key);
  const url=signB2Request('GET',key,{config,list:true,query:{versions:'',prefix:key,'max-keys':20}});
  const response=await b2Request(url,'GET',{signal});
  return parseB2Versions((await readBounded(response,1024*1024)).toString('utf8'),key);
}
// Never use an unversioned B2 DELETE: that would merely add a delete marker.
// Limit repeated work; incoming URLs can be replayed until expiry, so a prefix lifecycle
// rule is still required to remove late/abandoned versions.
export async function deleteObject(key,{provider=process.env.STORAGE_PROVIDER,config=process.env}={}) {
  objectKey(key);
  if(provider==='r2') { await r2Fetch('DELETE',key); return; }
  if(provider!=='b2') throw Error('Private object storage is not configured.');
  const signal=AbortSignal.timeout(15000);
  for(let pass=0;pass<4;pass++) {
    const {versions,truncated}=await listB2ObjectVersions(key,{config,signal});
    if(!versions.length) {
      if(truncated) throw Error('B2 cleanup incomplete: listing limit reached.');
      return;
    }
    for(const versionId of versions) {
      const url=signB2Request('DELETE',key,{config,query:{versionId}});
      await b2Request(url,'DELETE',{allow404:true,signal});
    }
  }
  throw Error('B2 cleanup incomplete: follow-up required.');
}
