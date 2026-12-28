'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ClerkProvider, useClerk, useUser } from '@clerk/nextjs';
import { usePathname, useRouter } from 'next/navigation';
import { notifyToast } from '@/lib/notifications';

const AuthContext = createContext(null);
function ClerkAuthBridge({ children }) {
  const { user: clerkUser, isLoaded } = useUser();
  const { signOut } = useClerk();
  const [profile, setProfile] = useState(null);
  const [profileUserId, setProfileUserId] = useState(null);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!isLoaded) return;
    if (!clerkUser) {
      setProfile(null);
      setProfileUserId(null);
      setProfileError('');
      return;
    }

    let active = true;
    setProfile(null);
    setProfileUserId(null);
    setProfileError('');
    fetch('/api/account/profile', { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (!response.ok) throw new Error(result?.error || 'Could not load your profile.');
        return result;
      })
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setProfileUserId(clerkUser.id);
      })
      .catch((error) => {
        if (!active) return;
        setProfileError(error.message || 'Could not load your profile.');
        setProfileUserId(clerkUser.id);
      });

    return () => {
      active = false;
    };
  }, [clerkUser, isLoaded]);

  const user = useMemo(() => {
    if (!clerkUser) return null;
    return {
      id: clerkUser.id,
      name: profile?.name || clerkUser.fullName || clerkUser.firstName || 'Player',
      username: profile?.username || '',
      email: profile?.email || '',
      isAdmin: profile?.role === 'admin',
    };
  }, [clerkUser, profile]);

  const value = useMemo(() => ({
    user,
    ready: isLoaded && (!clerkUser || profileUserId === clerkUser.id),
    configured: true,
    profileError,
    setUser: async (updated) => {
      if (!clerkUser || !updated) throw new Error('Sign in to update your profile.');
      const response = await fetch('/api/account/profile', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result.error || 'Could not save your profile.');
      }
      setProfile(result);
      setProfileError('');
    },
    signOut,
    deleteUser: async () => {
      if (!clerkUser) return;
      const response = await fetch('/api/account/profile', {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error || 'Could not delete your account.');
      }
      setProfile(null);
    },
  }), [user, isLoaded, profileUserId, profileError, signOut, clerkUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function UnconfiguredAuth({ children }) {
  const value = useMemo(() => ({
    user: null,
    ready: true,
    configured: false,
    signOut: async () => {},
  }), []);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children, configured }) {
  if (!configured) return <UnconfiguredAuth>{children}</UnconfiguredAuth>;
  return (
    <ClerkProvider>
      <ClerkAuthBridge>{children}</ClerkAuthBridge>
    </ClerkProvider>
  );
}

export const useAuth = () => useContext(AuthContext);

export function useRequireAuth() {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (auth?.ready && !auth.user) {
      notifyToast('Please sign in to access your account.');
      router.replace(`/signin?next=${encodeURIComponent(pathname)}`);
    }
  }, [auth?.ready, auth?.user, pathname, router]);

  return auth || { user: null, ready: false, signOut: async () => {} };
}
