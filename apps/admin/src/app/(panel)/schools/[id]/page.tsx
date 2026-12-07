import { SchoolDetailView } from "@/components/views/school-detail-view";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kurum" };

export default async function SchoolPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SchoolDetailView schoolId={id} />;
}
