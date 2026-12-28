import { Suspense } from 'react';
import TopUp from '@/components/topup/TopUp';

export const metadata = { title: 'KiraVault' };

export default function HomePage() {
  // TopUp reads ?product=... so it must sit inside Suspense.
  return (
    <Suspense fallback={null}>
      <TopUp />
    </Suspense>
  );
}
