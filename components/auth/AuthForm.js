'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { SignIn, SignUp } from '@clerk/nextjs';
import { useAuth } from '@/context/auth';

export default function AuthForm({ mode = 'signin' }) {
  const { configured } = useAuth();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get('next');
  const redirectUrl = requestedNext && requestedNext.startsWith('/') && !requestedNext.startsWith('//')
    ? requestedNext
    : '/account';

  if (!configured) {
    return (
      <section className="card auth">
        <h1>Sign-in setup required</h1>
        <p className="muted">
          Customer accounts use Clerk. Add the Clerk publishable and secret keys
          to your server environment, then restart the app. Guest checkout remains available.
        </p>
        <Link href="/" className="link">Continue as a guest</Link>
      </section>
    );
  }

  const Widget = mode === 'signup' ? SignUp : SignIn;
  return (
    <div className="auth-clerk">
      <Widget
        routing="hash"
        signInUrl="/signin"
        signUpUrl="/signup"
        signUpFields={mode === 'signup' ? ['firstName', 'lastName', 'emailAddress', 'password'] : undefined}
        forceRedirectUrl={redirectUrl}
        appearance={{
          elements: {
            rootBox: { width: '100%', maxWidth: '440px' },
            card: { width: '100%', boxShadow: 'none', border: 'none' },
          },
        }}
      />
    </div>
  );
}
