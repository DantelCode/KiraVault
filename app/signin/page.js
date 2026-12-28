import { Suspense } from 'react';
import AuthForm from '@/components/auth/AuthForm';

export const metadata = { title: 'Sign in' };

export default function SignInPage() {
  return (
    <div className="auth-page">
      <Suspense fallback={null}>
        <AuthForm mode="signin" />
      </Suspense>
    </div>
  );
}
