import { StudentDailyLog } from "@/components/kid/student-daily-log";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
import { studentText } from "@/lib/student-copy";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: (locale) => `${studentText(locale, "readingLog")} — li-nooks`,
    index: false,
  });

export default function Page() {
  return <StudentDailyLog />;
}
