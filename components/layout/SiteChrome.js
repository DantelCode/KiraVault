'use client';

import { usePathname } from 'next/navigation';
import Footer from '@/components/layout/Footer';
import Loader from '@/components/layout/Loader';
import Navbar from '@/components/layout/Navbar';
import ClockSkewNotice from '@/components/layout/ClockSkewNotice';

export default function SiteChrome({ children }) {
  const pathname = usePathname();
  const isAuthPage = pathname === '/signin' || pathname === '/signup';

  if (isAuthPage) {
    return (
      <>
        <ClockSkewNotice />
        <main className="main main--auth">{children}</main>
      </>
    );
  }

  return (
    <>
      <Loader />
      <Navbar />
      <ClockSkewNotice />
      <main className="main">{children}</main>
      <Footer />
    </>
  );
}
