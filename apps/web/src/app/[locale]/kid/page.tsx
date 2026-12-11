import { AuthOptions } from "@/components/auth/auth-options";
import { KidEntry } from "@/components/kid/kid-entry";
import { KidShell } from "@/components/kid/kid-shell";
import { SeoLinks } from "@/components/seo-links";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";
import { quizText } from "@/lib/quiz-copy";
import { Mascot } from "@linooks/ui/components";
import Image from "next/image";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.kid.title" });

/** Öğrenci girişi. Çocuk güvenliği: dış bağlantı, reklam, paylaşım yok. */
export default async function KidLoginPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <KidShell path="/kid" libraryLink={false} adultContent={<AuthOptions />}>
      <SeoLinks locale={locale} path="/kid" />
      <div className="mx-auto grid max-w-5xl items-center gap-8 py-4 sm:py-10 lg:grid-cols-2 lg:gap-16">
        <div className="text-center lg:text-left">
          <Mascot
            as={Image}
            pose="books"
            width={400}
            priority
            className="mx-auto h-52 w-52 object-contain sm:h-72 sm:w-72 lg:mx-0"
          />
          <p className="mt-5 text-sm font-bold uppercase tracking-widest text-[var(--lk-accent)]">
            Li-Nooks
          </p>
          <h1 className="mt-3 text-4xl font-black leading-tight sm:text-5xl">{t("kid.title")}</h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--lk-muted)]">
            {quizText(locale, "libraryLead")}
          </p>
        </div>
        <KidEntry />
      </div>
    </KidShell>
  );
}
