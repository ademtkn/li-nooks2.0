import { StudentSettings } from "@/components/kid/student-settings";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
import { studentText } from "@/lib/student-copy";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: (locale) => `${studentText(locale, "settingsTitle")} — li-nooks`,
    index: false,
  });

export default function Page() {
  return <StudentSettings />;
}
