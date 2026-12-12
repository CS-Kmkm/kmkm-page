import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { defaultMetadata } from "@/lib/metadata";
import WebVitals from "@/components/common/WebVitals";
import StructuredData, { buildPersonSchema } from "@/components/common/StructuredData";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { LocaleHtml } from "@/lib/i18n";
import { siteConfig } from "@/lib/site";
import { validateAnalyticsConfig } from '@/lib/securityHeaders';
import { themeConfig } from '@/lib/theme';

// Mirrors getStoredThemePreference/validateStoredPreference so the pre-paint
// class always matches what ThemeProvider resolves on mount.
const themeInitScript = `(function(){try{var t=null;try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(themeConfig.storageKey)}));if(p&&typeof p.timestamp==='number'&&typeof p.version==='string'&&(p.theme==='light'||p.theme==='dark'||p.theme==='system')){t=p.theme;}}catch(e){}var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

// Optimize font loading with display swap and preload
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  preload: true,
});

export const metadata: Metadata = {
  ...defaultMetadata,
  metadataBase: siteConfig.siteUrl ? new URL(siteConfig.siteUrl) : undefined,
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { gaId } = validateAnalyticsConfig(process.env.NEXT_PUBLIC_GA_ID);
  return (
    <LocaleHtml className={inter.variable}>
      <head>
        {/* Apply the stored or system theme before first paint to avoid a dark-mode flash */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`font-sans antialiased bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-200`}>
        {/* Site-wide schema.org identity, shared by both locale trees */}
        <StructuredData data={buildPersonSchema()} />

        <ThemeProvider>
          {children}
        </ThemeProvider>
        
        {/* Web Vitals reporting */}
        <WebVitals />
        
        {/* Performance monitoring script (optional) */}
        {process.env.NODE_ENV === 'production' && gaId && (
          <>
            <script
              async
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', {
                    send_page_view: false,
                    page_title: document.title,
                    page_location: window.location.origin + window.location.pathname,
                    page_referrer: document.referrer.split(/[?#]/)[0],
                  });
                `,
              }}
            />
          </>
        )}
      </body>
    </LocaleHtml>
  );
}
