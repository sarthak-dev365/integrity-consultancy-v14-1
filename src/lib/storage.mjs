import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import {searchableText} from './document-text.mjs';
import { fetchObject, deleteObject, isObjectProvider, readBounded } from './object-storage.mjs';
import { isLocal } from './db.mjs';
import { validateResume, checksum } from './security.mjs';
const localDir = () => resolve('.private/documents');
const safeId = (id) => {
  if (!/^[\w-]{10,180}$/.test(id)) throw new Error('Invalid document ID');
  return id;
};
async function token() {
  const body = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN || '',
    grant_type: 'refresh_token',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body,
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('Drive authorization failed.');
  return (await res.json()).access_token;
}
async function ensurePrivateDrive(accessToken) {
  const folder = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID;
  if (!folder) throw new Error('Private Google Drive folder is not configured.');
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/files/' +
      encodeURIComponent(safeId(folder)) +
      '/permissions?fields=permissions(type,role),nextPageToken',
    { headers: { Authorization: 'Bearer ' + accessToken }, cache: 'no-store' },
  );
  if (!res.ok) throw new Error('Cannot verify Drive folder permissions.');
  const permissions = await res.json();
  if (
    permissions.nextPageToken ||
    !Array.isArray(permissions.permissions) ||
    permissions.permissions.some((p) => p.type === 'anyone' || p.type === 'domain')
  )
    throw new Error('Drive folder must not have public or domain-wide access.');
}
const isLocalStorage = () => process.env.STORAGE_PROVIDER === 'local-dev' && isLocal();
export function assertScannerConfigured() {
  let url;
  try { url=new URL(process.env.MALWARE_SCAN_URL); } catch { /* missing or malformed URL */ }
  if (!url || url.protocol !== 'https:' || url.username || url.password || !process.env.MALWARE_SCAN_TOKEN)
    throw new Error('Production uploads require a configured HTTPS malware scanner.');
}
export async function scan(bytes) {
  if (isLocalStorage()) return 'local-unscanned';
  assertScannerConfigured();
  const res = await fetch(process.env.MALWARE_SCAN_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.MALWARE_SCAN_TOKEN,
      'Content-Type': 'application/octet-stream',
    },
    body: bytes,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok || (await res.json()).clean !== true)
    throw new Error('Document did not pass malware scanning.');
  return 'clean';
}
export async function storeResume(file, maxBytes = 3 * 1024 * 1024) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = validateResume(file.name, bytes, file.type, maxBytes);
  const scanStatus = await scan(bytes);
  let storageId = randomUUID();
  if (isLocalStorage()) {
    await mkdir(localDir(), { recursive: true });
    await writeFile(resolve(localDir(), safeId(storageId)), bytes, { flag: 'wx' });
  } else if (isObjectProvider(process.env.STORAGE_PROVIDER)) {
    storageId='clean/'+storageId;
    await fetchObject('PUT',storageId,{body:bytes,type:'application/octet-stream',size:bytes.length});
  } else {
    if (process.env.STORAGE_PROVIDER !== 'google-drive' || !process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID)
      throw new Error('Private Google Drive is not configured.');
    const accessToken = await token();
    await ensurePrivateDrive(accessToken);
    const boundary = 'ic-' + randomUUID();
    const meta = JSON.stringify({
      name: storageId + '.' + ext,
      parents: [process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID],
    });
    const body = Buffer.concat([
      Buffer.from(
        '--' +
          boundary +
          '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
          meta +
          '\r\n--' +
          boundary +
          '\r\nContent-Type: application/octet-stream\r\n\r\n',
      ),
      bytes,
      Buffer.from('\r\n--' + boundary + '--'),
    ]);
    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + accessToken,
          'Content-Type': 'multipart/related; boundary=' + boundary,
        },
        body,
        cache: 'no-store',
      },
    );
    if (!res.ok) throw new Error('Drive upload failed');
    storageId = (await res.json()).id;
  }
  return {
    storageId,
    provider: isLocalStorage() ? 'local-dev' : process.env.STORAGE_PROVIDER,
    filename: file.name.replace(/[\x00-\x1f/\\]/g, '_').slice(0, 180),
    ext,
    size: bytes.length,
    sha256: checksum(bytes),
    scanStatus,
    ...await searchableText(bytes,ext),
  };
}
export async function readResume(meta) {
  if (meta.provider === 'local-dev') {
    if (!isLocal()) throw new Error('Local documents disabled');
    const bytes = await readFile(resolve(localDir(), safeId(meta.storageId)));
    if (checksum(bytes) !== meta.sha256) throw new Error('Document integrity verification failed');
    return bytes;
  }
  if(isObjectProvider(meta.provider)){
    if(meta.scanStatus!=='clean')throw Error('Document not cleared.');
    const bytes=await readBounded(await fetchObject('GET',meta.storageId,{provider:meta.provider,...(meta.b2Version?{version:meta.b2Version}:{})}),Math.min(Number(meta.size)||0,25*1024*1024));
    if(checksum(bytes)!==meta.sha256)throw Error('Document integrity verification failed');
    return bytes;
  }
  if (meta.provider !== 'google-drive' || meta.scanStatus !== 'clean')
    throw new Error('Document unavailable');
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/files/' +
      encodeURIComponent(safeId(meta.storageId)) +
      '?alt=media',
    { headers: { Authorization: 'Bearer ' + (await token()) }, cache: 'no-store' },
  );
  if (!res.ok) throw new Error('Drive download failed');
  const bytes = Buffer.from(await res.arrayBuffer());
  if (checksum(bytes) !== meta.sha256) throw new Error('Document integrity verification failed');
  return bytes;
}
export async function removeResume(meta) {
  if(isObjectProvider(meta.provider)){await deleteObject(meta.storageId,{provider:meta.provider});return;}
  if (meta.provider === 'local-dev') {
    if (!isLocal()) throw new Error('Local documents disabled');
    await unlink(resolve(localDir(), safeId(meta.storageId)));
    return;
  }
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(safeId(meta.storageId)),
    {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + (await token()) },
      cache: 'no-store',
    },
  );
  if (!res.ok && res.status !== 404) throw new Error('Drive cleanup failed');
}
