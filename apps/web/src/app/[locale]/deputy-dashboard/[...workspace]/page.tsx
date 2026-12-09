import { SchoolWorkspace } from "@/components/workspace/school-workspace";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";
import { notFound } from "next/navigation";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.deputyDashboard.title", index: false });
export default async function SchoolWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; workspace: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { workspace } = await params;
  const query = await searchParams;
  const [section, id] = workspace;
  const lists = ["teachers", "manage", "classes"];
  const simple = [
    "statistics",
    "assignments",
    "reports",
    "school-report",
    "subscription",
    "school-subscription",
    "profile",
  ];
  if (
    workspace.length > 2 ||
    !section ||
    (!lists.includes(section) && !simple.includes(section)) ||
    (simple.includes(section) && id) ||
    (id && !(section === "classes" && ["create", "new"].includes(id)) && !/^[1-9]\d*$/.test(id))
  )
    notFound();
  return (
    <SchoolWorkspace
      segments={workspace}
      initialQuery={typeof query.q === "string" ? query.q : ""}
    />
  );
}
