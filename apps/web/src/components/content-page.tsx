import { SeoLinks } from "@/components/seo-links";
import type { Locale } from "@/i18n/config";
import type { ReactNode } from "react";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { Sky } from "./sky";

export function ContentPage({
  locale,
  path,
  children,
}: {
  locale: Locale;
  path: string;
  children: ReactNode;
}) {
  return (
    <div className="lk-page v2-marketing flex flex-col">
      <SeoLinks locale={locale} path={path} />
      <Sky />
      <SiteHeader locale={locale} path={path} />
      <main
        id="main"
        className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pt-28 sm:px-6 sm:pt-32"
      >
        {children}
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
