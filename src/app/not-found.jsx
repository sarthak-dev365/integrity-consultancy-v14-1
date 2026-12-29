import Link from 'next/link';
export default function NotFound() {
  return (
    <section className="section container empty">
      <h1>Page not found</h1>
      <p>The page or opportunity is no longer available.</p>
      <Link href="/" className="btn navy">
        Return home
      </Link>
    </section>
  );
}
