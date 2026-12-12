import { StudentProfile } from "@/components/kid/student-profile";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
import { studentText } from "@/lib/student-copy";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: (locale) => `${studentText(locale, "myProfile")} — li-nooks`,
    index: false,
  });

export default function Page() {
  return <StudentProfile />;
}
