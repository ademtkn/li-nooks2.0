import { AuthOptions } from "@/components/auth/auth-options";
import { CredentialsForm } from "@/components/auth/credentials-form";
import { KidShell } from "@/components/kid/kid-shell";
import { SeoLinks } from "@/components/seo-links";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";
import { quizText } from "@/lib/quiz-copy";
import { Card, Mascot } from "@linooks/ui/components";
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
        <Card data-theme="light" className="p-6 sm:p-8">
          <h2 className="mb-5 text-center text-xl font-bold text-[var(--lk-text)]">
            {t("kid.subtitle")}
          </h2>
          <CredentialsForm variant="student" />
        </Card>
      </div>
    </KidShell>
  );
}
