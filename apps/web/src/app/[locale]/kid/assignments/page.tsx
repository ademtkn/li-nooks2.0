import { StudentAssignments } from "@/components/kid/student-assignments";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
import { studentText } from "@/lib/student-copy";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: (locale) => `${studentText(locale, "assignmentsTitle")} — li-nooks`,
    index: false,
  });

export default function Page() {
  return <StudentAssignments />;
}
