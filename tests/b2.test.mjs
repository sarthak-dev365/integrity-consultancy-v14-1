import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,createHash} from 'node:crypto';
import {signObject,validateObjectConfiguration,parseB2Versions,deleteObject,fetchObject,storageVariables} from '../src/lib/object-storage.mjs';
import {assertScannerConfigured,storeResume,readResume} from '../src/lib/storage.mjs';
import {storeVideo} from '../src/lib/video.mjs';
const config={B2_BUCKET:'integrity-consultancy-v13-staging',B2_REGION:'us-east-005',B2_ENDPOINT:'https://s3.us-east-005.backblazeb2.com',B2_ACCESS_KEY_ID:'test-access',B2_SECRET_ACCESS_KEY:'dummy-secret'};
const key='incoming/12345678-1234-1234-1234-123456789abc';
const now=new Date('2026-01-01T00:00:00Z');
const sign=(method='GET',options={})=>new URL(signObject(method,key,{provider:'b2',config,now,...options}));
test('B2 signed PUT uses region, path, fixed size/type and valid SigV4',()=>{
  const url=sign('PUT',{type:'application/pdf',size:123,ttl:600});
  assert.equal(url.hostname,'s3.us-east-005.backblazeb2.com');
  assert.equal(url.pathname,'/'+config.B2_BUCKET+'/'+key);
  assert.equal(url.searchParams.get('X-Amz-Credential'),'test-access/20260101/us-east-005/s3/aws4_request');
  assert.equal(url.searchParams.get('X-Amz-SignedHeaders'),'content-length;content-type;host');
  assert.equal(url.searchParams.get('X-Amz-Expires'),'600');
  const h=(k,m)=>createHmac('sha256',k).update(m).digest();
  const query=url.search.slice(1).split('&X-Amz-Signature=')[0];
  const canonical=['PUT',url.pathname,query,'content-length:123\ncontent-type:application/pdf\nhost:'+url.hostname+'\n','content-length;content-type;host','UNSIGNED-PAYLOAD'].join('\n');
  const key4=h(h(h(h('AWS4'+config.B2_SECRET_ACCESS_KEY,'20260101'),'us-east-005'),'s3'),'aws4_request');
  assert.equal(url.searchParams.get('X-Amz-Signature'),h(key4,'AWS4-HMAC-SHA256\n20260101T000000Z\n20260101/us-east-005/s3/aws4_request\n'+createHash('sha256').update(canonical).digest('hex')).toString('hex'));
  assert(!url.href.includes(config.B2_SECRET_ACCESS_KEY));
});
test('B2 rejects unsafe endpoint, region mismatches, traversal and unsupported methods',()=>{
  assert.throws(()=>validateObjectConfiguration('b2',{...config,B2_ENDPOINT:'https://evil.invalid'}),/invalid/);
  assert.throws(()=>validateObjectConfiguration('b2',{...config,B2_REGION:'auto'}),/invalid/);
  assert.throws(()=>signObject('GET','../secrets',{provider:'b2',config}),/Invalid object/);
  assert.throws(()=>sign('DELETE'),/operation/);
  assert.throws(()=>sign('PUT',{size:-1}),/length/);
  assert.equal(storageVariables('b2').length,5);
  assert.deepEqual(storageVariables('constructor'),[]);
});
test('B2 parser accepts exact keys only, including delete markers, and rejects malformed XML',()=>{
  const xml='<ListVersionsResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><IsTruncated>false</IsTruncated><Version><Key>'+key+'</Key><VersionId>v1</VersionId></Version><DeleteMarker><Key>'+key+'</Key><VersionId>v2</VersionId></DeleteMarker><Version><Key>'+key+'-other</Key><VersionId>v3</VersionId></Version></ListVersionsResult>';
  assert.deepEqual(parseB2Versions(xml,key),{versions:['v1','v2'],truncated:false});
  assert.throws(()=>parseB2Versions('<Error/>',key),/Invalid/);
  assert.throws(()=>parseB2Versions('<ListVersionsResult><IsTruncated>false</IsTruncated><Version><Key>'+key+'</Key></Version></ListVersionsResult>',key),/Invalid/);
});
test('B2 cleanup permanently deletes explicit versions, never bare-key deletes or other objects',async(t)=>{
  const versions=['v1','v2+reserved'];const deletes=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const u=new URL(url);
    assert.equal(u.hostname,'s3.us-east-005.backblazeb2.com');
    assert(u.searchParams.get('X-Amz-Signature'));
    if(opts.method==='GET'){
      assert.equal(u.searchParams.get('prefix'),key);
      assert(u.searchParams.has('versions'));
      return new Response('<ListVersionsResult><IsTruncated>false</IsTruncated>'+versions.map(v=>'<Version><Key>'+key+'</Key><VersionId>'+v+'</VersionId></Version>').join('')+'<Version><Key>'+key+'-other</Key><VersionId>keep</VersionId></Version></ListVersionsResult>');
    }
    assert.equal(opts.method,'DELETE');
    assert.equal(u.pathname,'/'+config.B2_BUCKET+'/'+key);
    const id=u.searchParams.get('versionId');assert(versions.includes(id));
    deletes.push(id);versions.splice(versions.indexOf(id),1);return new Response(null,{status:204});
  });
  await deleteObject(key,{provider:'b2',config});
  assert.deepEqual(deletes,['v1','v2+reserved']);assert.equal(versions.length,0);
});
test('B2 fetch fails safely with HTTP errors and never leaks signed URLs',async(t)=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('private error token',{status:403}));
  await assert.rejects(fetchObject('GET',key,{provider:'b2',config}),e=>e.message==='B2 private object storage request failed (403).');
});
test('missing or non-HTTPS scanner is rejected before cloud upload',()=>{
  const previous=[process.env.MALWARE_SCAN_URL,process.env.MALWARE_SCAN_TOKEN];
  try{
    delete process.env.MALWARE_SCAN_URL; delete process.env.MALWARE_SCAN_TOKEN;
    assert.throws(assertScannerConfigured,/scanner/);
    process.env.MALWARE_SCAN_URL='http://example.invalid';process.env.MALWARE_SCAN_TOKEN='dummy';
    assert.throws(assertScannerConfigured,/HTTPS/);
    process.env.MALWARE_SCAN_URL='https://example.invalid';assert.doesNotThrow(assertScannerConfigured);
  }finally{
    for(const [i,k] of ['MALWARE_SCAN_URL','MALWARE_SCAN_TOKEN'].entries())if(previous[i]===undefined)delete process.env[k];else process.env[k]=previous[i];
  }
});

test('resume and video use B2 only after scanner approval; resume read preserves provider and checksum',async(t)=>{
  const vars={...config,STORAGE_PROVIDER:'b2',MALWARE_SCAN_URL:'https://scanner.example.invalid/scan',MALWARE_SCAN_TOKEN:'dummy-scan',RESUME_EXTRACT_URL:''};
  const previous=Object.fromEntries(Object.keys(vars).map(k=>[k,process.env[k]]));
  Object.assign(process.env,vars);
  t.after(()=>{for(const [k,v] of Object.entries(previous))if(v===undefined)delete process.env[k];else process.env[k]=v;});
  let clean=true,scanCount=0,uploads=0,corrupt=false;
  const objects=new Map();
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const u=new URL(url);
    if(u.hostname==='scanner.example.invalid'){
      scanCount++;
      assert.equal(opts.headers.Authorization,'Bearer dummy-scan');
      return Response.json({clean});
    }
    assert.equal(u.hostname,'s3.us-east-005.backblazeb2.com');
    assert.match(u.pathname,/\/clean\/[a-f0-9-]{36}$/);
    if(opts.method==='PUT'){
      uploads++;objects.set(u.pathname,Buffer.from(opts.body));return new Response(null,{status:200});
    }
    return new Response(corrupt?Buffer.alloc(objects.get(u.pathname).length):objects.get(u.pathname));
  });
  const bytes=Buffer.from('%PDF-1.4\n% synthetic\n%%EOF');
  const file=new File([bytes],'test.pdf',{type:'application/pdf'});
  const resume=await storeResume(file);
  assert.equal(resume.provider,'b2');
  assert.equal(resume.scanStatus,'clean');
  assert.deepEqual(await readResume(resume),bytes);
  corrupt=true;
  await assert.rejects(readResume(resume),/integrity verification failed/);
  const video=Buffer.alloc(32);video.write('ftyp',4);
  const meta=await storeVideo('synthetic.mp4',video,'video/mp4');
  assert.equal(meta.provider,'b2');assert.equal(meta.scanStatus,'clean');
  assert.equal(uploads,2);
  clean=false;
  await assert.rejects(storeResume(file),/malware scanning/);
  await assert.rejects(storeVideo('synthetic.mp4',video,'video/mp4'),/malware scanning/);
  assert.equal(uploads,2);assert.equal(scanCount,4);
});
