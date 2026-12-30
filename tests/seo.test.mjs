import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSite } from '../src/lib/site-config.mjs';
import { parseSiteConfig } from '../src/lib/site-store.mjs';
import { baseURL, productionPublic, indexingAllowed, robotsPolicy, privateSeoPath, PUBLIC_PAGES } from '../src/lib/seo-policy.mjs';
import { homeMetadata, staticMetadata, identitySchema, breadcrumbs, jobListMetadata, detailMetadata, sitemapEntries } from '../src/lib/site-seo.mjs';
import { jobStructuredData, jsonLD } from '../src/lib/elite.mjs';
const env = { IC_MODE: 'production', IC_DEPLOYMENT: 'public', APP_URL: 'https://integrityconsultancy.in', VERCEL_ENV: 'production' };
const origin = 'https://www.integrityconsultancy.in';
const site = structuredClone(defaultSite);
const job = { id: 'job-1', title: 'Physics Faculty', kind: 'job', status: 'published', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z', data: { description: 'Teach Physics.', city: 'Kota', state: 'Rajasthan', location: 'Kota, Rajasthan', institution: 'Private institute', confidential: true } };
test('canonical origin matches the established www redirect without mutating APP_URL', () => {
  assert.equal(baseURL(env).href, origin + '/');
  assert.equal(baseURL({...env,APP_URL:origin}).href, origin+'/');
  assert.equal(env.APP_URL,'https://integrityconsultancy.in');
  assert.equal(baseURL({...env,APP_URL:'https://admin.integrityconsultancy.in'}).hostname,'admin.integrityconsultancy.in');
  assert.equal(baseURL({APP_URL:'http://localhost:3000'}).origin,'http://localhost:3000');
});
test('indexing is explicitly public production only and respects CMS opt-out', () => {
  assert(productionPublic(env)); assert(indexingAllowed(site,env));
  for (const changes of [{IC_DEPLOYMENT:'admin'},{IC_DEPLOYMENT:'combined'},{IC_MODE:'local'},{IC_MODE:'staging'},{VERCEL_ENV:'preview'},{VERCEL_TARGET_ENV:'preview'},{APP_URL:'https://test.vercel.app'},{APP_URL:'http://integrityconsultancy.in'}]) {
    const e={...env,...changes}; assert(!indexingAllowed(site,e));assert.equal(robotsPolicy(site,e).rules.disallow,'/');
  }
  const off=structuredClone(site);off.seo.indexing=false;assert(!indexingAllowed(off,env));assert.equal(robotsPolicy(off,env).sitemap,undefined);
});
test('robots isolates protected route trees but does not block employer-services or managed images', () => {
  const r=robotsPolicy(site,env); assert.equal(r.sitemap,origin+'/sitemap.xml');
  assert(r.rules.disallow.includes('/employer$'));assert(r.rules.disallow.includes('/employer/'));assert(!r.rules.disallow.includes('/employer'));
  assert(r.rules.allow.includes('/api/site-media/'));
  for (const path of ['/employer-services','/jobs','/faq','/api/site-media/11111111-1111-1111-1111-111111111111']) assert(!privateSeoPath(path));
  for (const path of ['/admin','/admin/jobs','/faculty/profile','/api/resume/1','/employer/login','/login','/register','/forgot-password','/reset-password','/admin-login']) assert(privateSeoPath(path));
});
test('all public metadata has unique brand title, canonical, social preview and index policy', () => {
  const home=homeMetadata(site,env);assert.equal(home.alternates.canonical,origin+'/');assert(home.title.absolute.startsWith('Integrity Consultancy'));
  const titles=new Set([home.title.absolute]);
  for (const key of PUBLIC_PAGES) {
    const m=staticMetadata(site,key,false,env);
    assert.equal(m.alternates.canonical,origin+'/'+key);
    assert.equal(m.openGraph.url,m.alternates.canonical);
    assert.equal(m.openGraph.title,m.title.absolute);assert.equal(m.twitter.title,m.title.absolute);
    assert.equal(m.title.absolute.match(/Integrity Consultancy/gi)?.length,1);
    assert(m.description);assert(m.robots.index);assert(!titles.has(m.title.absolute));titles.add(m.title.absolute);
  }
  const login=staticMetadata(site,'login',true,env);assert(!login.robots.index);assert(!login.robots.follow);assert(!login.alternates);
});
test('former default SEO values upgrade independently and custom CMS values and layout survive', () => {
  const old=structuredClone(site);old.seo.title='Integrity Consultancy | Education Recruitment Across India';
  old.seo.description='Custom approved description';old.seo.indexing=false;
  old.pages.about.seoTitle='About Integrity Consultancy';old.pages.about.seoDescription='Our custom about description';
  const result=parseSiteConfig(JSON.stringify(old));
  assert.equal(result.seo.title,site.seo.title);assert.equal(result.seo.description,'Custom approved description');assert.equal(result.seo.indexing,false);
  assert.equal(result.pages.about.seoTitle,site.pages.about.seoTitle);assert.equal(result.pages.about.seoDescription,'Our custom about description');
  assert.deepEqual(result.home,old.home);assert.deepEqual(result.theme,old.theme);
});
test('organization and WebSite share a canonical identity and only configured official links', () => {
  const schema=identitySchema(site,env);const [org,website]=schema['@graph'];
  assert.equal(org.url,origin+'/');assert.equal(website.url,org.url);assert.equal(website.publisher['@id'],org['@id']);
  assert.equal(org.name,'Integrity Consultancy');assert.equal(org.logo,origin+site.brand.logo);assert(!org.sameAs);
  const b=breadcrumbs(site,[['Teaching jobs','/jobs'],['Physics Faculty','/jobs/job-1']],env);
  assert.deepEqual(b.itemListElement.map(x=>x.position),[1,2,3]);assert.equal(b.itemListElement[2].item,origin+'/jobs/job-1');
  assert(!jsonLD(identitySchema({...site,brand:{...site.brand,name:'</script>'}},env)).includes('<'));
});
test('filter combinations and secondary pagination are noindex, tracking parameters keep canonical', () => {
  assert(jobListMetadata(site,{utm_source:'google'},env).robots.index);
  assert.equal(jobListMetadata(site,{page:'1',sort:'newest'},env).alternates.canonical,origin+'/jobs');
  for(const params of [{q:'Physics'},{location:'Kota'},{page:'2'},{page:'0'},{page:['1','2']},{sort:'featured'}]){
    const m=jobListMetadata(site,params,env);assert(!m.robots.index);assert(m.robots.follow);assert(!m.alternates);
  }
});
test('public detail metadata and schema exclude draft, expired, deleted and ambiguous remote jobs', () => {
  const m=detailMetadata(site,job,'job',env);assert.equal(m.alternates.canonical,origin+'/jobs/job-1');assert(!JSON.stringify(m).includes('Private institute'));
  const schema=jobStructuredData(job,baseURL(env));assert.equal(schema.jobLocation.address.addressLocality,'Kota');assert.equal(schema.jobLocation.address.addressRegion,'Rajasthan');assert.equal(schema.hiringOrganization.name,'confidential');
  for(const row of [{...job,status:'draft'},{...job,deleted_at:'2026-01-01'},{...job,data:{...job.data,expiry:'2000-01-01'}}]){
    assert(!detailMetadata(site,row,'job',env).robots.index);assert.equal(jobStructuredData(row,baseURL(env)),null);
  }
  assert.equal(jobStructuredData({...job,data:{...job.data,type:'Remote'}},baseURL(env)),null);
  assert.equal(jobStructuredData({...job,data:{...job.data,city:'',state:'',location:'Pan India'}},baseURL(env)),null);
});
test('sitemap includes all public routes and only eligible records, with canonical deduplicated URLs', async () => {
  const blog={id:'article-1',kind:'blog',status:'published',data:{body:'Career tips'}};
  const calls=[];
  const records=async q=>{calls.push(q);return {rows:q.kind==='job'?[job,job,{...job,id:'expired',data:{...job.data,expiry:'2000-01-01'}},{...job,id:'../admin'}]:[blog,{...blog,id:'draft',status:'draft'},{...blog,id:'deleted',deleted_at:'yes'}],total:4};};
  const entries=await sitemapEntries(site,env,records),urls=entries.map(x=>x.url);
  assert.equal(entries.length,PUBLIC_PAGES.length+3);assert.equal(urls.length,new Set(urls).size);
  assert(urls.every(url=>url.startsWith(origin+'/')));assert(urls.includes(origin+'/employer-services'));assert(urls.includes(origin+'/jobs/job-1'));assert(urls.includes(origin+'/blog/article-1'));
  assert(!urls.some(url=>/expired|draft|deleted|\/admin|\/faculty|\/login/.test(url)));
  assert.equal(entries.find(x=>x.url.endsWith('/job-1')).lastModified.toISOString(),job.updated_at.replace('Z','.000Z'));
  assert.equal(calls.length,2);assert.deepEqual(await sitemapEntries(site,{...env,VERCEL_ENV:'preview'},()=>assert.fail()),[]);
});
test('sitemap paginates rather than silently dropping records after 200', async () => {
  const entries=await sitemapEntries(site,env,async ({kind,page})=>kind==='job'?{rows:Array.from({length:page===1?200:1},(_,i)=>({...job,id:'job-'+((page-1)*200+i)})),total:201}:{rows:[],total:0});
  assert(entries.some(x=>x.url===origin+'/jobs/job-200'));
});
