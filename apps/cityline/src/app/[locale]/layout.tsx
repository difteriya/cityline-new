import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { locales, labels } from "../../lib/content";
import type { Locale } from "../../../../../modules/cityline/content";
import "../globals.css";
import "../../../../../modules/cityline/original.css";
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider
          locale={locale}
          messages={labels[locale as Locale]}
          timeZone="Asia/Baku"
        >
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
