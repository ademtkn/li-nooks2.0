import { LegalPage } from "@/components/legal-page";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.terms.title" });

export default async function TermsPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  return (
    <LegalPage
      locale={locale}
      path="/terms"
      title="terms.title"
      sections={["terms.s1", "terms.s2", "terms.s3", "terms.s4"]}
    />
  );
}
