import { SchoolWorkspace } from "@/components/workspace/school-workspace";
import { type LocaleParams, pageMetadata } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, {
    title: "meta.deputyDashboard.title",
    index: false,
  });

export default function DeputyDashboardPage() {
  return <SchoolWorkspace />;
}
