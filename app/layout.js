import Providers from '@/context/Providers';
import SiteChrome from '@/components/layout/SiteChrome';
import Script from 'next/script';
import { SITE } from '@/lib/config';
import '@/styles/globals.css';

export const metadata = {
  title: { default: `${SITE.name}`, template: `%s | ${SITE.name}` },
  description: SITE.description,
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fff7fb' },
    { media: '(prefers-color-scheme: dark)', color: '#15122b' },
  ],
};

// Runs before first paint so a saved light/dark choice never flashes.
const themeScript = `try{var t=localStorage.getItem('kv-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export default function RootLayout({ children }) {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body>
        <Providers clerkConfigured={clerkConfigured}>
          <SiteChrome>{children}</SiteChrome>
        </Providers>
        {/* <SakugaScripts /> */}
      </body>
    </html>
  );
}
