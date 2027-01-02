import { currentUser } from '@/lib/auth.mjs';
import { listRecords, audit } from '@/lib/records.mjs';
import { safeCSV } from '@/lib/security.mjs';
import { modules } from '@/lib/catalog.mjs';
export async function GET(req) {
  const user = await currentUser(req.headers);
  if (user?.role !== 'admin') return new Response('Forbidden', { status: 403 });
  const params=new URL(req.url).searchParams;const kind=params.get('kind');
  const filters=Object.fromEntries(['q','status','category','subject','location','minExperience','qualification','availability','salary','teachingMode','employmentType'].map(k=>[k,params.get(k)||undefined]));
  if (!modules.some((m) => m.kind === kind) || kind === 'resume')
    return new Response('Invalid report', { status: 400 });
  const lines = [['ID', 'Title', 'Status', 'Created', 'Details'].map(safeCSV).join(',')];
  let page = 1,
    total = 0;
  do {
    const rows = await listRecords({ ...filters, kind, limit: 200, page });
    total = rows.total;
    for (const r of rows.rows)
      lines.push(
        [r.id, r.title, r.status, r.created_at, JSON.stringify(r.data)].map(safeCSV).join(','),
      );
    page++;
  } while ((page - 1) * 200 < Math.min(total, 10000));
  await audit(user.id, 'export:' + kind, kind);
  return new Response('\uFEFF' + lines.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="integrity-' + kind + '.csv"',
      'Cache-Control': 'private, no-store',
    },
  });
}
