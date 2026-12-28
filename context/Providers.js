'use client';

import { AuthProvider } from './auth';
import { LocaleProvider } from './locale';
import { ThemeProvider } from './theme';
import { PointsPreferenceProvider } from './PointsPreference';
import ToastHost from '@/components/layout/ToastHost';

export default function Providers({ children, clerkConfigured }) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider configured={clerkConfigured}>
          <PointsPreferenceProvider>
            {children}
            <ToastHost />
          </PointsPreferenceProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
