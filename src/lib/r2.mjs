import {createHmac,createHash} from 'node:crypto';
const enc=s=>encodeURIComponent(String(s)).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
const hash=s=>createHash('sha256').update(s).digest('hex');
const hmac=(key,s)=>createHmac('sha256',key).update(s).digest();
export function r2Configured(){return ['R2_ACCOUNT_ID','R2_BUCKET','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY'].every(k=>Boolean(process.env[k]));}
export function signR2(method,key,{ttl=120,type,size,now=new Date(),config=process.env}={}){
 const {R2_ACCOUNT_ID:account,R2_BUCKET:bucket,R2_ACCESS_KEY_ID:access,R2_SECRET_ACCESS_KEY:secret}=config;
 if(!/^[a-f0-9]{32}$/i.test(account||'')||!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket||'')||!access||!secret)throw Error('R2 private storage configuration incomplete.');
 if(!/^(incoming|clean)\/[a-f0-9-]{36}$/.test(key))throw Error('Invalid object key.');
 const host=account+'.r2.cloudflarestorage.com',path='/'+enc(bucket)+'/'+key.split('/').map(enc).join('/'),date=now.toISOString().replace(/[:-]|\.\d{3}/g,''),day=date.slice(0,8),scope=day+'/auto/s3/aws4_request';
 const headers={host};if(type)headers['content-type']=type;if(size!==undefined)headers['content-length']=String(size);
 const names=Object.keys(headers).sort(),signed=names.join(';');
 const params={'X-Amz-Algorithm':'AWS4-HMAC-SHA256','X-Amz-Credential':access+'/'+scope,'X-Amz-Date':date,'X-Amz-Expires':String(Math.min(900,Math.max(1,ttl))),'X-Amz-SignedHeaders':signed};
 const q=Object.keys(params).sort().map(k=>enc(k)+'='+enc(params[k])).join('&');
 const canonical=[method,path,q,names.map(k=>k+':'+headers[k]+'\n').join(''),signed,'UNSIGNED-PAYLOAD'].join('\n');
 const signature=hmac(hmac(hmac(hmac('AWS4'+secret,day),'auto'),'s3'),'aws4_request');
 const sig=hmac(signature,['AWS4-HMAC-SHA256',date,scope,hash(canonical)].join('\n')).toString('hex');
 return 'https://'+host+path+'?'+q+'&X-Amz-Signature='+sig;
}
export async function r2Fetch(method,key,options={}){
 const {body,type,size}=options;
 const url=signR2(method,key,{type,size});
 const response=await fetch(url,{method,body,headers:{...(type?{'Content-Type':type}:{}),...(size!==undefined?{'Content-Length':String(size)}:{})},cache:'no-store',signal:AbortSignal.timeout(50000)});
 if(!response.ok&&!(method==='DELETE'&&response.status===404))throw Error('Private object storage request failed ('+response.status+').');
 return response;
}
export async function readBounded(response,limit){
 const reader=response.body?.getReader();if(!reader)throw Error('Empty object.');
 let total=0;const parts=[];try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw Error('Document exceeds permitted size.');}parts.push(Buffer.from(value));}}finally{reader.releaseLock();}
 return Buffer.concat(parts);
}
