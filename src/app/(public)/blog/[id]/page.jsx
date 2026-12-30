import {getPublishedSite} from '@/lib/site-store.mjs';
import {detailMetadata,breadcrumbs,blogOpen} from '@/lib/site-seo.mjs';
import {jsonLD} from '@/lib/elite.mjs';
import { notFound } from 'next/navigation';
import { getRecord } from '@/lib/records.mjs';
import { PageIntro } from '@/components/site';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}){const {id}=await params,r=await getRecord(id);return detailMetadata(await getPublishedSite({seo:true}),r,'blog');}
export default async function Blog({ params }) {
  const { id } = await params;
  const r = await getRecord(id);
  if (!blogOpen(r)) notFound();
  const site=await getPublishedSite();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbs(site,[[site.pages.blog.title,"/blog"],[r.title,"/blog/"+id]]))}}/>
      <PageIntro title={r.title} eyebrow="Career insights" description={r.data.summary} />
      <article className="container section prose prose-copy">{r.data.body}</article>
    </>
  );
}
