import { type TeacherSection, TeacherWorkspace } from "@/components/workspace/teacher-workspace";
import { notFound } from "next/navigation";
const sections = [
  "classes",
  "students",
  "reading",
  "assignments",
  "quizzes",
  "library",
  "reports",
  "profile",
] as const;
const readId = (value: string | undefined) =>
  value && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : undefined;
export default async function TeacherRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; workspace: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { workspace } = await params;
  const [section, rawId, ...rest] = workspace;
  const query = await searchParams;
  if (
    !sections.includes(section as (typeof sections)[number]) ||
    rest.length ||
    (rawId && !["classes", "assignments"].includes(section))
  )
    notFound();
  const recordId = readId(rawId);
  if (rawId && !recordId) notFound();
  const first = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : undefined;
  return (
    <TeacherWorkspace
      section={section as TeacherSection}
      recordId={recordId}
      initialClassId={readId(first("class"))}
      initialBookId={readId(first("book"))}
      initialQuery={first("q") ?? ""}
      settings={first("tab") === "settings"}
    />
  );
}
