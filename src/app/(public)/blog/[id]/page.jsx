import { notFound } from 'next/navigation';
import { getRecord } from '@/lib/records.mjs';
import { PageIntro } from '@/components/site';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}){const {id}=await params,r=await getRecord(id);if(r?.kind!=='blog'||r.status!=='published'||r.deleted_at)return {title:'Not found',robots:{index:false,follow:false}};return {title:r.title,description:(r.data.summary||r.data.description||r.title).slice(0,160),alternates:{canonical:'/blog/'+id},openGraph:{title:r.title,description:(r.data.summary||r.data.description||r.title).slice(0,160)}};}
export default async function Blog({ params }) {
  const { id } = await params;
  const r = await getRecord(id);
  if (r?.kind !== 'blog' || r.status !== 'published') notFound();
  return (
    <>
      <PageIntro title={r.title} eyebrow="Career insights" description={r.data.summary} />
      <article className="container section prose prose-copy">{r.data.body}</article>
    </>
  );
}
