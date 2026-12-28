import Link from 'next/link';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="container container--narrow">
      <div className="card empty">
        <h1>404</h1>
        <p>This page wandered off the map.</p>
        <Link href="/" className="link">
          Back to the shop
        </Link>
      </div>
    </div>
  );
}
