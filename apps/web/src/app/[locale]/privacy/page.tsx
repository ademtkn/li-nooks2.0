import { LegalPage } from "@/components/legal-page";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.privacy.title" });

export default async function PrivacyPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  return (
    <LegalPage
      locale={locale}
      path="/privacy"
      title="privacy.title"
      sections={["privacy.s1", "privacy.s2", "privacy.s3", "privacy.s4"]}
    />
  );
}
