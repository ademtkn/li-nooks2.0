import { legacyPortalPath } from "@/lib/portal-navigation";
import { notFound, redirect } from "next/navigation";
export default async function CatchAll({
  params,
}: { params: Promise<{ locale: string; rest: string[] }> }) {
  const { rest } = await params;
  const target = legacyPortalPath(rest);
  if (target) redirect(target);
  notFound();
}
