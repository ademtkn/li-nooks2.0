import { StudentLibrary } from "@/components/kid/student-library";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
import { studentText } from "@/lib/student-copy";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: (locale) => `${studentText(locale, "libraryTitle")} — li-nooks`,
    index: false,
  });

export default function Page() {
  return <StudentLibrary />;
}
