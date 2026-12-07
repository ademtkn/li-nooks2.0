import "@linooks/ui/styles.css";
import "../globals.css";
import { Providers } from "@/components/providers";
import { CANONICAL_ORIGIN, locales } from "@/i18n/config";
import { getClientMessages, getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, readLocale } from "@/lib/metadata";
import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import type { ReactNode } from "react";

// cyrillic-ext: Kırgızca ө, ү, ң harfleri.
const nunito = Nunito({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  variable: "--font-brand",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_ORIGIN),
  icons: { icon: "/brand/favicon-64.png", apple: "/brand/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#16257D" };

export const generateStaticParams = () => locales.map((locale) => ({ locale }));

export default async function RootLayout({
  children,
  params,
}: LocaleParams & { children: ReactNode }) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <html lang={locale}>
      <body className={`${nunito.variable} font-brand antialiased`}>
        <a
          href="#main"
          className="sr-only z-[60] rounded-pill bg-white px-4 py-2 font-extrabold text-ln-navy focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
        >
          {t("common.skip")}
        </a>
        <Providers locale={locale} messages={getClientMessages(locale)}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
