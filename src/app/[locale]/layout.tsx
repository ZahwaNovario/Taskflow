import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { routing } from "@/i18n/routing";

import "../globals.css";

// Local font files copied from design/kit/fonts (latin subsets) — no runtime request to Google Fonts.
const fraunces = localFont({
  src: [
    { path: "../../assets/fonts/fraunces-latin.woff2", weight: "400 900", style: "normal" },
    { path: "../../assets/fonts/fraunces-latin-italic.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const geist = localFont({
  src: "../../assets/fonts/geist-latin.woff2",
  weight: "300 800",
  variable: "--font-geist",
  display: "swap",
});

const geistMono = localFont({
  src: "../../assets/fonts/geist-mono-latin.woff2",
  weight: "400 700",
  variable: "--font-geist-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f1e8",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
    title: { default: t("title"), template: "%s · Taskflow" },
    description: t("description"),
    applicationName: "Taskflow",
    appleWebApp: { capable: true, title: "Taskflow", statusBarStyle: "default" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      className={`${fraunces.variable} ${geist.variable} ${geistMono.variable}`}
    >
      <body className="min-h-dvh bg-canvas font-sans text-fg antialiased">
        <NextIntlClientProvider>
          {children}
          <ServiceWorkerRegister />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
