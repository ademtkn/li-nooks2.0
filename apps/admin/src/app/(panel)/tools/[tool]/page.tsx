import { ToolView } from "@/components/views/tool-view";
import { asTool, toolTitles } from "@/lib/tools";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tool: string }>;
}): Promise<Metadata> {
  const { tool } = await params;
  const slug = asTool(tool);
  return { title: slug ? toolTitles[slug] : "Araç" };
}

export default async function ToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  const slug = asTool(tool);
  if (!slug) notFound();
  return <ToolView tool={slug} />;
}
