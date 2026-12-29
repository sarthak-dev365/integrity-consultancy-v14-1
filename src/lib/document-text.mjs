import {inflateRawSync} from 'node:zlib';
// Extract only the main document.xml from a bounded ZIP entry. No filesystem extract,
// no XML external entities, no unbounded decompression. Unsupported files need review.
export function docxText(bytes){
 if(bytes.length<22)return '';
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(bytes.readUInt32LE(i)===0x06054b50){end=i;break;}
 if(end<0)return '';
 let pos=bytes.readUInt32LE(end+16);const count=bytes.readUInt16LE(end+10);if(count>2000)return '';
 for(let i=0;i<count;i++){
  if(pos+46>bytes.length||bytes.readUInt32LE(pos)!==0x02014b50)return '';
  const method=bytes.readUInt16LE(pos+10),flags=bytes.readUInt16LE(pos+8),compressed=bytes.readUInt32LE(pos+20),size=bytes.readUInt32LE(pos+24),nameLen=bytes.readUInt16LE(pos+28),extra=bytes.readUInt16LE(pos+30),comment=bytes.readUInt16LE(pos+32),offset=bytes.readUInt32LE(pos+42);
  if(pos+46+nameLen>bytes.length)return '';
  const name=bytes.subarray(pos+46,pos+46+nameLen).toString();
  pos+=46+nameLen+extra+comment;
  if(name!=='word/document.xml')continue;
  if(flags&1||size>2*1024*1024||offset+30>bytes.length||bytes.readUInt32LE(offset)!==0x04034b50)return '';
  const start=offset+30+bytes.readUInt16LE(offset+26)+bytes.readUInt16LE(offset+28);if(start+compressed>bytes.length)return '';
  const chunk=bytes.subarray(start,start+compressed);let xml;
  try{xml=(method===0?chunk:method===8?inflateRawSync(chunk,{maxOutputLength:2*1024*1024}):Buffer.alloc(0)).toString('utf8');}catch{return '';}
  return xml.replace(/<\/w:p>/g,'\n').replace(/<w:tab\s*\/>/g,' ').replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|apos);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"}[m])).trim().slice(0,12000);
 }
 return '';
}
export async function searchableText(bytes,ext){
 if(ext==='docx'){const text=docxText(bytes);if(text)return {searchText:text,extraction:'docx-text-review'};}
 if(process.env.RESUME_EXTRACT_URL&&process.env.RESUME_EXTRACT_TOKEN){
  try{const res=await fetch(process.env.RESUME_EXTRACT_URL,{method:'POST',headers:{Authorization:'Bearer '+process.env.RESUME_EXTRACT_TOKEN,'Content-Type':'application/octet-stream','X-Document-Type':ext},body:bytes,signal:AbortSignal.timeout(15000),cache:'no-store'});
   if(res.ok){const result=await res.json();if(typeof result.text==='string'&&result.text.trim())return {searchText:result.text.trim().slice(0,12000),extraction:'external-text-review'};}
  }catch{/* Archive remains available for manual indexing. */}
 }
 return {searchText:'',extraction:'manual-review'};
}
