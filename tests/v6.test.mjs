import test from 'node:test';
import assert from 'node:assert/strict';
import {signR2,readBounded} from '../src/lib/r2.mjs';
import {docxText} from '../src/lib/document-text.mjs';
import {validateResume} from '../src/lib/security.mjs';
const config={R2_ACCOUNT_ID:'a'.repeat(32),R2_BUCKET:'private-resumes',R2_ACCESS_KEY_ID:'test-access',R2_SECRET_ACCESS_KEY:'dummy-secret'};
test('R2 signed PUT binds private object path, content type and exact byte size',()=>{
 const url=new URL(signR2('PUT','incoming/12345678-1234-1234-1234-123456789abc',{type:'application/pdf',size:1024,ttl:600,now:new Date('2026-01-01T00:00:00Z'),config}));
 assert.equal(url.hostname,config.R2_ACCOUNT_ID+'.r2.cloudflarestorage.com');assert.equal(url.searchParams.get('X-Amz-SignedHeaders'),'content-length;content-type;host');
 assert.equal(url.searchParams.get('X-Amz-Expires'),'600');assert.match(url.searchParams.get('X-Amz-Signature'),/^[a-f0-9]{64}$/);assert(!url.href.includes(config.R2_SECRET_ACCESS_KEY));
 assert.throws(()=>signR2('GET','../secret',{config}),/Invalid object/);
});
test('bounded object reader rejects oversize content',async()=>{assert.equal((await readBounded(new Response('sample'),6)).toString(),'sample');await assert.rejects(readBounded(new Response('oversized'),3),/exceeds/);});
test('configurable upload size and safe malformed DOCX handling',()=>{const b=Buffer.concat([Buffer.from('%PDF-1.4'),Buffer.alloc(4*1024*1024)]);assert.throws(()=>validateResume('long.pdf',b,'application/pdf'));assert.equal(validateResume('long.pdf',b,'application/pdf',10*1024*1024),'pdf');assert.equal(docxText(Buffer.from('invalid zip')),'');});
