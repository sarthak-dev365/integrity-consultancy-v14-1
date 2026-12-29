'use client';
export default function ErrorPage({ reset }) {
  return (
    <div className="container section empty">
      <h2>Something went wrong</h2>
      <p>Please try again. If the issue persists, contact the website administrator.</p>
      <button className="btn navy" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
