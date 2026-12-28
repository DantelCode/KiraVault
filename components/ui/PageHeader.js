import Link from 'next/link';
import { ArrowLeftIcon } from '@/components/icons';

export default function PageHeader({ title, backHref = '/', children }) {
  return (
    <div className="pagehead">
      <Link href={backHref} className="icon-btn" aria-label="Go back">
        <ArrowLeftIcon />
      </Link>
      <h1>{title}</h1>
      <div className="pagehead__extra">{children}</div>
    </div>
  );
}
