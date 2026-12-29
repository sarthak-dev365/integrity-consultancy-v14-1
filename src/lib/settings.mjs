import { isLocal } from './db.mjs';
import { publicRecords } from './records.mjs';
const keys = {
  whatsapp_number: 'WHATSAPP_NUMBER',
  official_email: 'OFFICIAL_EMAIL',
  official_phone: 'OFFICIAL_PHONE',
  office_address: 'OFFICE_ADDRESS',
  whatsapp_group_url: 'WHATSAPP_GROUP_URL',
};
export async function publicSettings(site) {
  const b=site?.business;
  const extra={office_hours:b?.hours||'',office_map_url:b?.mapUrl||'',alternate_phone:b?.alternatePhone||'',preview:isLocal()&&b?.showContactPreview?{phone:b.previewPhone,email:b.previewEmail,address:b.previewAddress,hours:b.previewHours,whatsapp:b.previewWhatsapp}:null};
  if(site?.business?.useStudioContacts){
    const b=site.business;
    return {...extra,official_phone:b.phone,official_email:b.email,office_address:b.address,whatsapp_number:b.whatsappNumber,whatsapp_group_url:b.whatsappGroup};
  }
  const settings = {};
  for (const [key, env] of Object.entries(keys)) settings[key] = process.env[env] || '';
  try {
    const seen = new Set();
    for (const row of await publicRecords('setting')) {
      const key = row.data.key;
      if (key in keys && row.data.value && !seen.has(key)) {
        settings[key] = row.data.value;
        seen.add(key);
      }
    }
  } catch {}
  return {...settings,...extra};
}
