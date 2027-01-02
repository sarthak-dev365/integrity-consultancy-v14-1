import { cache } from 'react';
import { isLocal } from './db.mjs';
import { publicRecords } from './records.mjs';
import { officeLocation } from './office-location.mjs';
const keys = {
  whatsapp_number: 'WHATSAPP_NUMBER',
  official_email: 'OFFICIAL_EMAIL',
  official_phone: 'OFFICIAL_PHONE',
  office_address: 'OFFICE_ADDRESS',
  whatsapp_group_url: 'WHATSAPP_GROUP_URL',
};
export const publicSettings=cache(async function publicSettings(site) {
  const b=site?.business;
  const studioContacts=!!b?.useStudioContacts;
  const studioOffice=b?.useStudioOfficeLocation??studioContacts;
  const extra={office_hours:b?.hours||'',alternate_phone:b?.alternatePhone||'',preview:isLocal()&&b?.showContactPreview?{phone:b.previewPhone,email:b.previewEmail,address:b.showOfficeAddress===false?'':b.previewAddress,hours:b.previewHours,whatsapp:b.previewWhatsapp}:null};
  const settings={};
  if(!studioContacts||!studioOffice){
    for(const [key,env] of Object.entries(keys))settings[key]=process.env[env]||'';
    try{
      const seen=new Set();
      for(const row of await publicRecords('setting')){
        const key=row.data.key;
        if(key in keys&&row.data.value&&!seen.has(key)){settings[key]=row.data.value;seen.add(key);}
      }
    }catch{}
  }
  if(studioContacts)Object.assign(settings,{official_phone:b.phone,official_email:b.email,whatsapp_number:b.whatsappNumber,whatsapp_group_url:b.whatsappGroup});
  const address=b?.showOfficeAddress===false?'':studioOffice?b?.address:settings.office_address;
  return {...settings,...extra,...officeLocation(address,studioOffice?b?.mapUrl:'',studioOffice?b?.mapEmbedUrl:'')};
});
