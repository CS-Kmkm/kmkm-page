'use client';

import { createContext, useContext, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { getMessages, localeFromPathname, localizeHref } from './messages';
import type { Locale, Messages } from './messages';

export type { Locale, Messages };
export { getMessages, localeFromPathname, localizeHref };

const I18nContext = createContext<{ locale: Locale; messages: Messages }>({
  locale: 'ja',
  messages: getMessages('ja'),
});

export function LocaleProvider({ locale = 'ja', children }: { locale?: Locale; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, messages: getMessages(locale) }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

// The root layout is shared by both locale trees, so the document language has to follow the
// rendered route instead of a static config value. usePathname is available while the shell is
// rendered on the server, so the emitted HTML already carries the right lang attribute.
export function LocaleHtml({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <html lang={localeFromPathname(usePathname())} className={className} suppressHydrationWarning>
      {children}
    </html>
  );
}
