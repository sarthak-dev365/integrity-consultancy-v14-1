import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSite,validateSite} from '../src/lib/site-config.mjs';
import {parseSiteConfig} from '../src/lib/site-store.mjs';
import {publicSettings} from '../src/lib/settings.mjs';
import {OFFICE_ADDRESS,officeLocation,formatCopyright,validMapEmbedUrl} from '../src/lib/office-location.mjs';

test('approved address appears on current and earlier stored site configs without changing other contacts',()=>{
 const old=structuredClone(defaultSite);
 delete old.officeLocationVersion;
 delete old.business.useStudioOfficeLocation;
 delete old.business.mapEmbedUrl;
 delete old.footer.copyrightText;
 old.business.address='Prior address';
 old.business.showOfficeAddress=false;
 old.business.useStudioContacts=false;
 old.business.email='test@example.invalid';
 old.business.mapUrl='https://maps.google.com/maps?q=Old';
 old.footer.copyright='Custom owner';
 const cfg=parseSiteConfig(JSON.stringify(old));
 assert.equal(cfg.business.address,OFFICE_ADDRESS);
 assert.equal(cfg.business.showOfficeAddress,true);
 assert.equal(cfg.business.useStudioOfficeLocation,true);
 assert.equal(cfg.business.useStudioContacts,false);
 assert.equal(cfg.business.email,old.business.email);
 assert.equal(cfg.business.mapUrl,'');
 assert.equal(cfg.footer.copyright,'Custom owner');
 assert.equal(formatCopyright(cfg.footer,2027),'© 2027 Custom owner. All rights reserved.');
});
test('future custom edits and address visibility survive config parsing',async()=>{
 const cfg=structuredClone(defaultSite);
 cfg.business.address='New client office';
 cfg.business.mapUrl='https://maps.app.goo.gl/example';
 cfg.business.mapEmbedUrl='https://www.google.com/maps/embed?pb=example';
 cfg.footer.copyrightText='Copyright {name} • {year} | Custom notice';
 const saved=parseSiteConfig(JSON.stringify(validateSite(cfg)));
 assert.equal(saved.business.address,cfg.business.address);
 assert.equal(saved.business.mapUrl,cfg.business.mapUrl);
 const location=await publicSettings(saved);
 assert.equal(location.office_map_url,cfg.business.mapUrl);
 assert.equal(location.office_map_embed_url,cfg.business.mapEmbedUrl);
 assert.equal(formatCopyright(saved.footer,2027),'Copyright Integrity Consultancy • 2027 | Custom notice');
 saved.business.showOfficeAddress=false;
 const hidden=await publicSettings(parseSiteConfig(JSON.stringify(saved)));
 for(const k of ['office_address','office_map_url','office_map_embed_url'])assert.equal(hidden[k],'');
 saved.business.address='';saved.business.showOfficeAddress=true;
 assert.equal((await publicSettings(saved)).office_map_url,'');
});
test('keyless directions and preview bind exact encoded address; invalid iframe hosts are refused',()=>{
 const location=officeLocation(OFFICE_ADDRESS);
 const directions=new URL(location.office_map_url),embed=new URL(location.office_map_embed_url);
 assert.equal(directions.hostname,'www.google.com');
 assert.equal(directions.searchParams.get('api'),'1');
 assert.equal(directions.searchParams.get('destination'),OFFICE_ADDRESS);
 assert.equal(embed.hostname,'maps.google.com');
 assert.equal(embed.searchParams.get('q'),OFFICE_ADDRESS);
 assert.equal(embed.searchParams.get('output'),'embed');
 for(const url of ['javascript:alert(1)','https://www.google.com.evil.invalid/maps/embed?pb=x','https://www.google.com/maps?q=x','https://user@www.google.com/maps/embed?pb=x','http://www.google.com/maps/embed?pb=x']){
  const cfg=structuredClone(defaultSite);
  cfg.business.mapEmbedUrl=url;
  assert.equal(validMapEmbedUrl(url),false);
  assert.throws(()=>validateSite(cfg),/Google Maps/);
 }
 assert.equal(officeLocation('   ','https://maps.app.goo.gl/example').office_map_url,'');
 assert.equal(formatCopyright({copyright:'Owner',copyrightText:''},2027),'');
});
