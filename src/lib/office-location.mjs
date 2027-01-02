export const OFFICE_ADDRESS='39, Street No. 2, Saket Colony, Ajabpur Kalan, Dehradun, Uttarakhand – 248121, India';

export function validMapEmbedUrl(value){
  try{
    const u=new URL(value);
    return u.protocol==='https:'&&u.hostname==='www.google.com'&&!u.username&&!u.password&&!u.port&&u.pathname==='/maps/embed'&&!!u.searchParams.get('pb');
  }catch{return false;}
}

export function officeLocation(value,mapUrl='',mapEmbedUrl=''){
  const address=typeof value==='string'?value.trim():'';
  if(!address)return {office_address:'',office_map_url:'',office_map_embed_url:''};
  const directions=new URL('https://www.google.com/maps/dir/');
  directions.searchParams.set('api','1');
  directions.searchParams.set('destination',address);
  // Address-based preview requires no API key. A verified Google share embed is optional.
  const preview=new URL('https://maps.google.com/maps');
  preview.searchParams.set('q',address);
  preview.searchParams.set('output','embed');
  return {office_address:address,office_map_url:mapUrl||directions.toString(),office_map_embed_url:validMapEmbedUrl(mapEmbedUrl)?mapEmbedUrl:preview.toString()};
}

export function formatCopyright(footer,year=new Date().getFullYear()){
  const template=footer?.copyrightText??'© {year} {name}. All rights reserved.';
  return template.replace(/\{(year|name)\}/g,(_,token)=>token==='year'?String(year):footer?.copyright||'').trim();
}
