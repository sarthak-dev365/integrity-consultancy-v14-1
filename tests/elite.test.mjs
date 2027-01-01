import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV,matchFaculty,jobStructuredData,jsonLD,publicMetricPath} from '../src/lib/elite.mjs';
test('CSV accepts BOM, quoted comma, pipe arrays and refuses unknown columns',()=>{
 const s='\uFEFFname,mobile,email,category,subjects,qualification\r\n"Example, Test",9876543210,example@example.invalid,NEET,Physics|Chemistry,MSc';
 const [r]=parseCSV(s);assert.equal(r.name,'Example, Test');assert.deepEqual(r.subjects,['Physics','Chemistry']);assert.throws(()=>parseCSV('name,password\nA,B'));
 assert.throws(()=>parseCSV('name,mobile,email,category,subjects,qualification\n"unterminated'));
});
test('weighted matching explains criteria and excludes core mismatch',()=>{
 const j={data:{subject:'Physics',category:'NEET',experience:'5',location:'Kota',qualification:'MSc'}};
 const p={data:{subjects:['Physics'],category:'NEET',experience:'8',city:'Kota',qualification:'MSc',availability:'Immediately'}};
 assert.equal(matchFaculty(j,p).score,100);assert.equal(matchFaculty(j,p).eligible,true);p.data.subjects=['Biology'];assert.equal(matchFaculty(j,p).eligible,false);assert.equal(matchFaculty(j,p).score,65);
});
test('monitor only accepts public paths, no query data or private routes',()=>{
 assert.equal(publicMetricPath('/admin'),null);assert.equal(publicMetricPath('/jobs?email=x'),null);assert.equal(publicMetricPath('/jobs'),' /jobs'.trim());
});
test('JobPosting omits expired/draft jobs and confidential institution name; escapes markup',()=>{
 const r={id:'job',title:'Teacher',kind:'job',status:'published',created_at:'2026-01-01T00:00:00Z',data:{description:'<script>',location:'Kota',institution:'Hidden school',confidential:true}};
 const s=jobStructuredData(r,'https://example.invalid');assert.equal(s.hiringOrganization.name,'confidential');assert(!jsonLD(s).includes('<'));r.status='draft';assert.equal(jobStructuredData(r,'https://example.invalid'),null);
});

test('faculty matching supports jobs with multiple selected subjects and categories',()=>{
 const j={data:{subject:['Physics','Chemistry'],category:['JEE','JEE Advanced'],experience:'4',location:'Dehradun'}};
 const p={data:{subjects:['Chemistry'],category:'JEE Advanced',experience:'6',city:'Dehradun',qualification:'MSc',availability:'Immediately'}};
 assert.equal(matchFaculty(j,p).eligible,true);
});
