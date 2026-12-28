import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { locales, labels } from "../../lib/content";
import type { Locale } from "../../../../../modules/cityline/content";
import "../globals.css";
import "../../../../../modules/cityline/original.css";
import "../../../../../modules/chatbot/chat.css";
import { ChatWidget } from "../../components/ChatWidget";
import { chatWidgetConfig } from "../../lib/chat";
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  // Bot answers are reviewed in Azerbaijani only.
  const chat = locale === "az" ? await chatWidgetConfig() : null;
  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider
          locale={locale}
          messages={labels[locale as Locale]}
          timeZone="Asia/Baku"
        >
          {children}
          {chat ? <ChatWidget locale={locale} config={chat} /> : null}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
